/**
 * Simulated Zero-Knowledge Proof System
 * 
 * NOTE: This is a SIMULATED implementation for educational purposes.
 * In production, use real ZKP libraries like Circom + SnarkJS.
 * 
 * What this simulates:
 * - Proof generation (patient side)
 * - Proof verification (verifier side)
 * - Privacy preservation (no sensitive data in proof)
 */



/**
 * Simulate Poseidon hash (used in ZK circuits)
 * In production: use circomlibjs
 */
const simulatePoseidonHash = (input) => {
  // Simple hash simulation for demo
  let hash = 0;
  const str = String(input);
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(16, '0').substring(0, 16);
};

/**
 * Convert string to field element (for circuit inputs)
 */
const stringToFieldElement = (str) => {
  let sum = 0;
  for (let i = 0; i < str.length; i++) {
    sum += str.charCodeAt(i) * (i + 1);
  }
  return sum % 21888242871839275222246405745257275088548364400416034343698204186575808495617n;
};

/**
 * Generate Zero-Knowledge Proof
 * 
 * @param {Object} credential - Credential data from blockchain
 * @param {Object} hospital - Hospital data from blockchain
 * @param {string} claimToProve - Specific claim to prove (e.g., "FIT_TO_FLY")
 * @param {number} minTrustScore - Minimum required trust score
 * @returns {Object} - { proof, publicSignals, metadata }
 */
export const generateZKProof = async (credential, hospital, claimToProve, minTrustScore = 50) => {
  console.log('🔐 Generating Zero-Knowledge Proof...');
  
  // Simulate computation time (real ZKP takes 2-5 seconds)
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Public inputs (visible to verifier)
  const publicInputs = {
    claimHash: simulatePoseidonHash(claimToProve),
    minTrustScore: minTrustScore,
    currentTimestamp: Math.floor(Date.now() / 1000)
  };
  
  // Private inputs (known only to patient, NOT included in proof)
  const privateInputs = {
    credentialId: credential.id,
    patientAddress: credential.patientAddress,
    hospitalId: credential.hospitalId,
    hospitalTrustScore: hospital.trustScore,
    claimValue: credential.claimValue,
    issuedAt: credential.issuedAt,
    expiresAt: credential.expiresAt,
    status: credential.status
  };
  
  // Perform checks (in real ZKP, this happens inside the circuit)
  const checks = {
    statusActive: privateInputs.status === 0,
    notExpired: privateInputs.expiresAt >= publicInputs.currentTimestamp,
    trustScoreMet: privateInputs.hospitalTrustScore >= publicInputs.minTrustScore,
    claimMatches: simulatePoseidonHash(privateInputs.claimValue) === publicInputs.claimHash
  };
  
  const allChecksPassed = Object.values(checks).every(check => check === true);
  
  // Generate proof (simulated)
  // In production: use snarkjs.groth16.fullProve()
  // Generate random hex strings for proof simulation
  const randomHex = () => Array.from({length: 64}, () => 
    Math.floor(Math.random() * 16).toString(16)).join('');
  
  const pi_a_0 = randomHex();
  const pi_a_1 = randomHex();
  const pi_b_00 = randomHex();
  const pi_b_01 = randomHex();
  const pi_b_10 = randomHex();
  const pi_b_11 = randomHex();
  const pi_c_0 = randomHex();
  const pi_c_1 = randomHex();
  
  // Create a signature that binds the proof to the public signals
  // This simulates the cryptographic binding in real ZKP
  const signatureInput = pi_a_0 + pi_c_0 + publicInputs.claimHash + publicInputs.minTrustScore + publicInputs.currentTimestamp;
  let signature = 0;
  for (let i = 0; i < signatureInput.length; i++) {
    signature = ((signature << 5) - signature) + signatureInput.charCodeAt(i);
    signature = signature & signature;
  }
  const proofSignature = Math.abs(signature).toString(16).padStart(16, '0');
  
  const proof = {
    pi_a: [pi_a_0, pi_a_1, "1"],
    pi_b: [
      [pi_b_00, pi_b_01],
      [pi_b_10, pi_b_11],
      ["1", "0"]
    ],
    pi_c: [pi_c_0, pi_c_1, "1"],
    protocol: "groth16",
    curve: "bn128",
    signature: proofSignature // Add signature for integrity check
  };
  
  // Public signals (output of the circuit)
  const publicSignals = [
    publicInputs.claimHash,
    String(publicInputs.minTrustScore),
    String(publicInputs.currentTimestamp),
    allChecksPassed ? "1" : "0" // isValid output
  ];
  
  // Metadata (for educational purposes, NOT part of real ZKP)
  const metadata = {
    generated: new Date().toISOString(),
    checksPerformed: checks,
    allChecksPassed,
    note: "This is a simulated proof. In production, use Circom + SnarkJS."
  };
  
  console.log('✅ Proof generated successfully');
  console.log('📊 Checks:', checks);
  
  return {
    proof,
    publicSignals,
    metadata,
    // For demo purposes, include what was proven (not in real ZKP)
    provenClaims: {
      claimType: claimToProve,
      minTrustScore: minTrustScore,
      timestamp: publicInputs.currentTimestamp
    }
  };
};

/**
 * Verify Zero-Knowledge Proof
 * 
 * @param {Object} proof - The proof object
 * @param {Array} publicSignals - Public signals from proof generation
 * @returns {Object} - { isValid, details }
 */
export const verifyZKProof = async (proof, publicSignals) => {
  console.log('🔍 Verifying Zero-Knowledge Proof...');
  
  // Simulate verification time (real ZKP verification is ~10ms)
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Basic validation
  if (!proof || !publicSignals) {
    return {
      isValid: false,
      error: 'Missing proof or public signals'
    };
  }
  
  // Validate proof structure
  if (!proof.pi_a || !proof.pi_b || !proof.pi_c) {
    return {
      isValid: false,
      error: 'Invalid proof structure'
    };
  }
  
  // Validate public signals
  if (!Array.isArray(publicSignals) || publicSignals.length !== 4) {
    return {
      isValid: false,
      error: 'Invalid public signals'
    };
  }
  
  // Validate proof components are valid hex strings and proper length
  const isValidHex = (str, expectedLength = null) => {
    if (typeof str !== 'string') return false;
    if (!/^[0-9a-f]+$/i.test(str)) return false;
    if (expectedLength && str.length !== expectedLength) return false;
    return true;
  };
  
  // Check pi_a components (should be 64 char hex strings)
  if (!isValidHex(proof.pi_a[0], 64) || !isValidHex(proof.pi_a[1], 64)) {
    console.log('❌ Invalid proof: pi_a has wrong format or length');
    return {
      isValid: false,
      error: 'Proof has been tampered with - invalid pi_a format'
    };
  }
  
  // Check pi_b components
  if (!isValidHex(proof.pi_b[0][0], 64) || !isValidHex(proof.pi_b[0][1], 64) || 
      !isValidHex(proof.pi_b[1][0], 64) || !isValidHex(proof.pi_b[1][1], 64)) {
    console.log('❌ Invalid proof: pi_b has wrong format or length');
    return {
      isValid: false,
      error: 'Proof has been tampered with - invalid pi_b format'
    };
  }
  
  // Check pi_c components
  if (!isValidHex(proof.pi_c[0], 64) || !isValidHex(proof.pi_c[1], 64)) {
    console.log('❌ Invalid proof: pi_c has wrong format or length');
    return {
      isValid: false,
      error: 'Proof has been tampered with - invalid pi_c format'
    };
  }
  
  // Validate proof signature (simulates cryptographic verification)
  console.log('🔍 Checking proof signature...');
  console.log('Proof has signature?', !!proof.signature);
  
  if (!proof.signature) {
    console.log('❌ Missing proof signature');
    return {
      isValid: false,
      error: 'Invalid proof - missing signature (old proof format)'
    };
  }
  
  // Extract public inputs
  const [claimHash, minTrustScore, timestamp, isValidSignal] = publicSignals;
  
  // Recompute signature to verify proof hasn't been tampered
  const signatureInput = proof.pi_a[0] + proof.pi_c[0] + claimHash + minTrustScore + timestamp;
  let expectedSignature = 0;
  for (let i = 0; i < signatureInput.length; i++) {
    expectedSignature = ((expectedSignature << 5) - expectedSignature) + signatureInput.charCodeAt(i);
    expectedSignature = expectedSignature & expectedSignature;
  }
  const computedSignature = Math.abs(expectedSignature).toString(16).padStart(16, '0');
  
  console.log('Expected signature:', computedSignature);
  console.log('Proof signature:', proof.signature);
  console.log('Signatures match?', proof.signature === computedSignature);
  
  if (proof.signature !== computedSignature) {
    console.log('❌ Proof signature mismatch - proof has been tampered');
    return {
      isValid: false,
      error: 'Proof has been tampered with - signature verification failed'
    };
  }
  
  console.log('✅ Signature verified successfully');
  
  // Validate timestamp is reasonable (not in future, not too old)
  const currentTime = Math.floor(Date.now() / 1000);
  const proofTimestamp = Number(timestamp);
  
  if (proofTimestamp > currentTime + 60) {
    console.log('❌ Proof timestamp is in the future');
    return {
      isValid: false,
      error: 'Proof timestamp is invalid (future)'
    };
  }
  
  if (currentTime - proofTimestamp > 3600) { // 1 hour old
    console.log('⚠️ Warning: Proof is more than 1 hour old');
  }
  
  // Check if proof claims validity
  const isValid = isValidSignal === "1";
  
  // In production: use snarkjs.groth16.verify(vKey, publicSignals, proof)
  // This would cryptographically verify the proof is valid
  
  console.log(isValid ? '✅ Proof verified successfully' : '❌ Proof verification failed');
  
  return {
    isValid,
    details: {
      claimHash,
      minTrustScore: Number(minTrustScore),
      timestamp: Number(timestamp),
      verifiedAt: new Date().toISOString()
    },
    note: "This is a simulated verification. In production, use SnarkJS with verification key."
  };
};

/**
 * Explain what the proof reveals and hides
 */
export const explainProofPrivacy = (credential, hospital) => {
  return {
    revealed: {
      claimType: "A specific claim is being proven (e.g., 'FIT_TO_FLY')",
      trustThreshold: "Minimum trust score requirement",
      timestamp: "When the proof was generated"
    },
    hidden: {
      credentialId: credential.id,
      patientIdentity: credential.patientAddress,
      hospitalName: hospital.name,
      exactTrustScore: hospital.trustScore,
      issuanceDate: credential.issuedAt,
      expiryDate: credential.expiresAt,
      medicalDetails: "All medical information in the credential"
    },
    proven: {
      credentialExists: "✅ Credential exists on blockchain",
      notRevoked: "✅ Credential is not revoked",
      notExpired: "✅ Credential is not expired",
      trustScoreMet: "✅ Hospital trust score meets threshold",
      claimValid: "✅ Credential contains the claimed value"
    }
  };
};

/**
 * Format proof for display
 */
export const formatProofForDisplay = (proof) => {
  return {
    protocol: proof.protocol,
    curve: proof.curve,
    proofSize: JSON.stringify(proof).length + ' bytes',
    components: {
      pi_a: '3 elements',
      pi_b: '3x2 matrix',
      pi_c: '3 elements'
    }
  };
};

/**
 * Estimate proof generation time
 */
export const estimateProofTime = () => {
  return {
    generation: '2-5 seconds',
    verification: '~10 milliseconds',
    proofSize: '~200 bytes',
    note: 'Times are for real ZKP implementation'
  };
};

export default {
  generateZKProof,
  verifyZKProof,
  explainProofPrivacy,
  formatProofForDisplay,
  estimateProofTime
};
