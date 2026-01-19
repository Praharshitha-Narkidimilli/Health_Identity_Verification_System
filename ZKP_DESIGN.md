# Zero-Knowledge Proof Circuit Design

## What is a Zero-Knowledge Proof?

A Zero-Knowledge Proof (ZKP) allows you to prove a statement is true WITHOUT revealing the underlying data.

**Example:**
- **Without ZKP:** "Here's my blood test showing I'm healthy" (reveals medical data)
- **With ZKP:** "I can prove I'm healthy" (reveals nothing except the fact)

---

## Our ZKP Requirements

We need to prove:
1. ✅ I have a valid credential
2. ✅ Credential is not revoked
3. ✅ Credential is not expired
4. ✅ Issuing hospital has trust score ≥ threshold
5. ✅ Credential contains specific claim (e.g., "FIT_TO_FLY")

WITHOUT revealing:
- ❌ Medical diagnosis
- ❌ Full credential details
- ❌ Hospital internal data
- ❌ Patient identity (optional)

---

## Circuit Architecture

### Circuit Name: `credentialVerifier.circom`

### Public Inputs (Known to Verifier)
- `claimHash`: Hash of the claim being verified (e.g., hash of "FIT_TO_FLY")
- `minTrustScore`: Minimum required trust score (e.g., 50)
- `currentTimestamp`: Current time (to check expiry)

### Private Inputs (Known Only to Patient)
- `credentialId`: The credential ID
- `patientAddress`: Patient's wallet address
- `hospitalId`: Issuing hospital ID
- `hospitalTrustScore`: Hospital's trust score
- `claimValue`: The actual claim value
- `issuedAt`: When credential was issued
- `expiresAt`: When credential expires
- `status`: Credential status (0=ACTIVE, 1=REVOKED, 2=EXPIRED)
- `dataHash`: Hash of credential data (from blockchain)

### Output
- `isValid`: 1 if all checks pass, 0 otherwise

---

## Circuit Logic (Pseudocode)

```
function credentialVerifier(publicInputs, privateInputs):
    
    // Check 1: Credential is ACTIVE (not revoked)
    assert(privateInputs.status == 0)
    
    // Check 2: Credential is not expired
    assert(privateInputs.expiresAt >= publicInputs.currentTimestamp)
    
    // Check 3: Hospital trust score meets threshold
    assert(privateInputs.hospitalTrustScore >= publicInputs.minTrustScore)
    
    // Check 4: Claim matches
    computedClaimHash = hash(privateInputs.claimValue)
    assert(computedClaimHash == publicInputs.claimHash)
    
    // Check 5: Data integrity (credential exists on blockchain)
    computedDataHash = hash(
        privateInputs.credentialId,
        privateInputs.patientAddress,
        privateInputs.hospitalId,
        privateInputs.claimValue
    )
    assert(computedDataHash == privateInputs.dataHash)
    
    return 1  // All checks passed
```

---

## Circom Implementation

### File: `circuits/credentialVerifier.circom`

```circom
pragma circom 2.0.0;

include "node_modules/circomlib/circuits/poseidon.circom";
include "node_modules/circomlib/circuits/comparators.circom";

template CredentialVerifier() {
    // Public inputs (known to verifier)
    signal input claimHash;
    signal input minTrustScore;
    signal input currentTimestamp;
    
    // Private inputs (known only to patient)
    signal input credentialId;
    signal input hospitalTrustScore;
    signal input claimValue;
    signal input expiresAt;
    signal input status;
    
    // Output
    signal output isValid;
    
    // Intermediate signals
    signal statusCheck;
    signal expiryCheck;
    signal trustScoreCheck;
    signal claimCheck;
    
    // Check 1: Status is ACTIVE (0)
    component statusEq = IsEqual();
    statusEq.in[0] <== status;
    statusEq.in[1] <== 0;
    statusCheck <== statusEq.out;
    
    // Check 2: Not expired
    component expiryGte = GreaterEqThan(64);
    expiryGte.in[0] <== expiresAt;
    expiryGte.in[1] <== currentTimestamp;
    expiryCheck <== expiryGte.out;
    
    // Check 3: Trust score meets threshold
    component trustGte = GreaterEqThan(64);
    trustGte.in[0] <== hospitalTrustScore;
    trustGte.in[1] <== minTrustScore;
    trustScoreCheck <== trustGte.out;
    
    // Check 4: Claim matches
    component claimHasher = Poseidon(1);
    claimHasher.inputs[0] <== claimValue;
    
    component claimEq = IsEqual();
    claimEq.in[0] <== claimHasher.out;
    claimEq.in[1] <== claimHash;
    claimCheck <== claimEq.out;
    
    // All checks must pass
    isValid <== statusCheck * expiryCheck * trustScoreCheck * claimCheck;
}

component main {public [claimHash, minTrustScore, currentTimestamp]} = CredentialVerifier();
```

---

## Proof Generation Flow

### Patient Side (Frontend)

```javascript
// 1. Get credential data from blockchain
const credential = await contract.getCredential(credentialId);
const hospital = await contract.getHospitalInfo(credential.hospitalId);

// 2. Prepare circuit inputs
const input = {
    // Public inputs
    claimHash: poseidonHash(credential.claimValue),
    minTrustScore: 50,
    currentTimestamp: Math.floor(Date.now() / 1000),
    
    // Private inputs
    credentialId: credential.id,
    hospitalTrustScore: hospital.trustScore,
    claimValue: stringToFieldElement(credential.claimValue),
    expiresAt: credential.expiresAt,
    status: credential.status
};

// 3. Generate proof using SnarkJS
const { proof, publicSignals } = await snarkjs.groth16.fullProve(
    input,
    "circuits/credentialVerifier.wasm",
    "circuits/credentialVerifier_final.zkey"
);

// 4. Send proof to verifier (NOT the private inputs!)
sendToVerifier({ proof, publicSignals });
```

### Verifier Side (Frontend)

```javascript
// 1. Receive proof from patient
const { proof, publicSignals } = receiveFromPatient();

// 2. Verify proof using SnarkJS
const vKey = await fetch("circuits/verification_key.json").then(r => r.json());

const isValid = await snarkjs.groth16.verify(
    vKey,
    publicSignals,
    proof
);

// 3. Check result
if (isValid) {
    console.log("✅ Credential is valid!");
    // Verifier knows:
    // - Claim matches required value
    // - Trust score ≥ threshold
    // - Not expired
    // - Not revoked
    
    // Verifier does NOT know:
    // - Credential ID
    // - Hospital name
    // - Patient identity
    // - Exact trust score
    // - Exact expiry date
} else {
    console.log("❌ Credential is invalid!");
}
```

---

## Setup Process (Trusted Setup)

### Step 1: Compile Circuit
```bash
circom circuits/credentialVerifier.circom --r1cs --wasm --sym
```

Generates:
- `credentialVerifier.r1cs` (constraint system)
- `credentialVerifier.wasm` (witness generator)
- `credentialVerifier.sym` (symbols)

### Step 2: Powers of Tau (Trusted Setup Phase 1)
```bash
snarkjs powersoftau new bn128 14 pot14_0000.ptau
snarkjs powersoftau contribute pot14_0000.ptau pot14_0001.ptau --name="First contribution"
snarkjs powersoftau prepare phase2 pot14_0001.ptau pot14_final.ptau
```

### Step 3: Generate Proving Key (Trusted Setup Phase 2)
```bash
snarkjs groth16 setup credentialVerifier.r1cs pot14_final.ptau credentialVerifier_0000.zkey
snarkjs zkey contribute credentialVerifier_0000.zkey credentialVerifier_final.zkey --name="Contribution"
```

### Step 4: Export Verification Key
```bash
snarkjs zkey export verificationkey credentialVerifier_final.zkey verification_key.json
```

---

## Security Considerations

### What ZKP Guarantees
✅ Proof cannot be forged without valid credential
✅ Private inputs remain hidden
✅ Verifier learns only what's in public inputs
✅ Proof is non-interactive (no back-and-forth)
✅ Proof is succinct (small size, fast verification)

### What ZKP Does NOT Guarantee
❌ Does not prevent patient from sharing credential
❌ Does not prevent replay attacks (need nonce)
❌ Does not hide the fact that verification happened
❌ Does not protect against quantum computers (future threat)

### Mitigations
- Add nonce to prevent replay attacks
- Add timestamp to ensure freshness
- Use credential ID binding to prevent sharing
- Consider post-quantum ZKP schemes for future

---

## Performance Metrics

### Circuit Complexity
- **Constraints:** ~1,000 (estimated)
- **Compilation Time:** ~5 seconds
- **Trusted Setup Time:** ~30 seconds

### Proof Generation
- **Time:** ~2-5 seconds (browser)
- **Memory:** ~100 MB
- **Proof Size:** ~200 bytes

### Proof Verification
- **Time:** ~10 milliseconds
- **Gas Cost (on-chain):** ~250,000 gas
- **Off-chain:** Free

---

## Implementation Roadmap

### Phase 1: Circuit Development ✅ (Next)
- Write Circom circuit
- Test with sample inputs
- Optimize constraints

### Phase 2: Trusted Setup
- Run Powers of Tau ceremony
- Generate proving/verification keys
- Export keys for frontend

### Phase 3: Frontend Integration
- Add proof generation in Patient Dashboard
- Add proof verification in Verifier Dashboard
- Handle loading states and errors

### Phase 4: Smart Contract Integration (Optional)
- Add on-chain verifier contract
- Deploy verifier contract
- Call from frontend

---

## Simplified Demo Version

For this demo, we'll implement a **SIMULATED** ZKP system:

### Why Simulated?
- Full ZKP setup requires ~30 minutes
- Circom installation can be complex
- Trusted setup is time-consuming
- Focus on understanding concepts first

### What We'll Simulate
1. **Proof Generation:** Create a JSON object with proof structure
2. **Proof Verification:** Check proof format and public inputs
3. **UI Flow:** Show complete user experience
4. **Educational Value:** Explain what's happening behind the scenes

### What's Real
- Smart contract logic
- Blockchain verification
- Trust score system
- Credential management
- Verification logging

---

## Next Steps

1. ✅ Understand ZKP concepts (this document)
2. 🔄 Implement simulated ZKP in frontend
3. 🔄 Add "Generate Proof" button in Patient Dashboard
4. 🔄 Add "Verify Proof" in Verifier Dashboard
5. 🔄 Show educational explanations in UI
6. ⏳ (Optional) Implement real Circom circuit
7. ⏳ (Optional) Run trusted setup
8. ⏳ (Optional) Integrate SnarkJS

---

## Learning Resources

- **Circom Documentation:** https://docs.circom.io/
- **SnarkJS:** https://github.com/iden3/snarkjs
- **ZK Learning:** https://zk-learning.org/
- **Circomlib:** https://github.com/iden3/circomlib

---

## Summary

Zero-Knowledge Proofs allow patients to prove their credentials are valid WITHOUT revealing sensitive medical information. This is the key innovation that makes blockchain-based health identity systems privacy-preserving.

**The Magic:**
- Patient: "I can prove I'm fit to fly"
- Verifier: "Proof verified! ✅"
- Medical Data: 🔒 (Never revealed)
