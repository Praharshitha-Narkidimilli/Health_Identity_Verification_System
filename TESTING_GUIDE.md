# Complete Testing Guide

## Phase 1: Installation & Setup

### Step 1: Install Root Dependencies
```bash
npm install
```

### Step 2: Install Frontend Dependencies
```bash
cd frontend
npm install
cd ..
```

### Step 3: Compile Smart Contract
```bash
npx hardhat compile
```

You should see: ✓ Compiled 1 Solidity file successfully

---

## Phase 2: Start the System

### Terminal 1: Start Hardhat Blockchain
```bash
npm run node
```

**IMPORTANT:** Keep this terminal open!

You'll see 20 test accounts. Copy these private keys:
- Account #0: Admin (deployer)
- Account #1: Hospital
- Account #2: Patient
- Account #3: Verifier

### Terminal 2: Deploy Smart Contract
```bash
npm run deploy
```

Save the contract address shown in output.

### Terminal 3: Start Backend Server
```bash
npm run backend
```

Backend runs on http://localhost:3001

### Terminal 4: Start Frontend
```bash
cd frontend
npm run dev
```

Frontend runs on http://localhost:5173

---

## Phase 3: MetaMask Setup

### Add Hardhat Local Network

1. Open MetaMask
2. Click network dropdown → "Add Network" → "Add a network manually"
3. Enter:
   - **Network Name:** Hardhat Local
   - **RPC URL:** http://127.0.0.1:8545
   - **Chain ID:** 31337
   - **Currency Symbol:** ETH
4. Click "Save"

### Import Test Accounts

For each account (Admin, Hospital, Patient, Verifier):

1. MetaMask → Click account icon → "Import Account"
2. Paste private key from Hardhat node terminal
3. Rename account (e.g., "Admin", "Hospital", "Patient", "Verifier")

---

## Phase 4: Complete Demo Walkthrough

### Step 1: Admin Registers Hospital

1. Open http://localhost:5173
2. Connect with **Admin account** (Account #0)
3. You'll see "Admin Dashboard"
4. Register Hospital:
   - **Hospital Wallet Address:** [Paste Account #1 address]
   - **Hospital Name:** City General Hospital
5. Click "Register Hospital"
6. **MetaMask popup will appear** → Confirm transaction
7. Wait for confirmation
8. Hospital should appear in the table with Trust Score: 80

### Step 2: Hospital Issues Credential

1. Switch MetaMask to **Hospital account** (Account #1)
2. Page will auto-refresh → You'll see "Hospital Dashboard"
3. Issue Credential:
   - **Patient Wallet Address:** [Paste Account #2 address]
   - **Credential Type:** FITNESS
   - **Claim Value:** FIT_TO_FLY
   - **Expiry (Days):** 365
   - **Upload Document:** Select any PDF or image file
4. Click "Issue Credential"
5. **MetaMask popup will appear** → Confirm transaction
6. Wait for confirmation
7. Credential should appear in "Issued Credentials" table

### Step 3: Patient Views Credential

1. Switch MetaMask to **Patient account** (Account #2)
2. Page will auto-refresh → You'll see "Patient Dashboard"
3. You should see 1 credential in your wallet
4. Click "View Details" on the credential
5. You'll see:
   - Credential information
   - Hospital details
   - IPFS hash
   - Verification history (empty for now)

### Step 4: Verifier Verifies Credential

1. Switch MetaMask to **Verifier account** (Account #3)
2. Page will auto-refresh → You'll see "Verifier Dashboard"
3. Verify Credential:
   - **Credential ID:** 1 (from patient's credential)
   - **Purpose:** Travel Clearance
4. Click "Verify Credential"
5. **MetaMask popup will appear** → Confirm transaction
6. Wait for confirmation
7. You'll see:
   - ✅ VERIFICATION SUCCESSFUL
   - Credential details
   - Validation checks (all green)
   - Hospital trust score

### Step 5: Submit Feedback

1. Still on Verifier Dashboard
2. After successful verification, you'll see "Submit Feedback" section
3. Click "👍 Positive Feedback"
4. **MetaMask popup will appear** → Confirm transaction
5. Hospital trust score will increase (80 → 82)

### Step 6: Patient Checks Verification History

1. Switch back to **Patient account** (Account #2)
2. Click "View Details" on your credential
3. Scroll to "Verification History"
4. You should see:
   - Verifier address
   - Purpose: "Travel Clearance"
   - Date/time
   - Result: Valid

### Step 7: Hospital Revokes Credential (Optional)

1. Switch to **Hospital account** (Account #1)
2. Find the issued credential in the table
3. Click "Revoke" button
4. Confirm the popup
5. **MetaMask popup will appear** → Confirm transaction
6. Credential status changes to "REVOKED"
7. Trust score decreases (82 → 77)

### Step 8: Verify Revoked Credential

1. Switch to **Verifier account** (Account #3)
2. Try to verify the same credential again
3. You'll see: ❌ VERIFICATION FAILED
4. Status shows "REVOKED"

---

## Phase 5: Testing Different Scenarios

### Test Case 1: Multiple Credentials
- Hospital issues multiple credentials to same patient
- Patient should see all credentials in wallet

### Test Case 2: Different Credential Types
- Issue FITNESS credential
- Issue VACCINATION credential
- Issue DISCHARGE credential

### Test Case 3: Expired Credentials
- Issue credential with Expiry: 0 days (will expire immediately)
- Try to verify → Should fail

### Test Case 4: Hospital Suspension
- Admin suspends hospital
- Hospital tries to issue credential → Should fail
- Admin reactivates hospital → Hospital can issue again

### Test Case 5: Trust Score Impact
- Submit multiple positive feedbacks → Trust score increases
- Submit negative feedbacks → Trust score decreases
- Revoke credentials → Trust score decreases

---

## Common Issues & Solutions

### Issue 1: MetaMask Not Popping Up
**Cause:** Transaction not being sent to blockchain
**Solution:** 
- Check console for errors
- Ensure wallet is connected
- Ensure on correct network (Chain ID: 31337)

### Issue 2: "Contract not deployed" Error
**Cause:** Contract address not found
**Solution:**
- Run: npm run deploy
- Check frontend/src/config/contract.json exists

### Issue 3: "Nonce too high" Error
**Cause:** MetaMask nonce out of sync
**Solution:**
- MetaMask → Settings → Advanced → Clear activity tab data

### Issue 4: Hardhat Node Crashed
**Cause:** Node process killed
**Solution:**
- Restart: npm run node
- Redeploy: npm run deploy
- Re-import accounts in MetaMask

### Issue 5: "Hospital already registered" Error
**Cause:** Trying to register same address twice
**Solution:**
- Use different wallet address
- Or restart Hardhat node (resets blockchain)

### Issue 6: Role Not Detected
**Cause:** Blockchain state not loaded
**Solution:**
- Disconnect and reconnect wallet
- Refresh page

---

## Verification Checklist

✅ Hardhat node running (Terminal 1)
✅ Contract deployed (Terminal 2)
✅ Backend running on :3001 (Terminal 3)
✅ Frontend running on :5173 (Terminal 4)
✅ MetaMask connected to Hardhat Local (Chain ID: 31337)
✅ Test accounts imported
✅ Admin can register hospitals
✅ Hospital can issue credentials
✅ Patient can view credentials
✅ Verifier can verify credentials
✅ Feedback updates trust score
✅ Revocation works
✅ Verification history tracked

---

## Next Steps: Zero-Knowledge Proofs

After completing the above tests, we'll implement:

1. **Circom Circuit Design**
   - Prove credential validity
   - Prove trust score threshold
   - Hide sensitive data

2. **Proof Generation**
   - Patient generates ZK proof
   - No medical data revealed

3. **Proof Verification**
   - Verifier checks proof
   - On-chain or off-chain verification

4. **Integration**
   - Add "Generate Proof" button in Patient Dashboard
   - Add "Verify Proof" in Verifier Dashboard

---

## Demo Script (For Presentation)

**Opening:**
"I'll demonstrate a blockchain-based health identity system with privacy-preserving verification."

**Act 1: Setup**
"First, the admin registers a hospital on the blockchain."
[Show Admin Dashboard → Register Hospital]

**Act 2: Issuance**
"The hospital issues a fitness certificate to a patient."
[Show Hospital Dashboard → Issue Credential]

**Act 3: Ownership**
"The patient now owns this credential in their digital wallet."
[Show Patient Dashboard → View Credential]

**Act 4: Verification**
"A verifier can check if the credential is valid without contacting the hospital."
[Show Verifier Dashboard → Verify Credential]

**Act 5: Trust**
"The verifier submits feedback, which updates the hospital's trust score."
[Show Feedback → Trust Score Update]

**Act 6: Audit**
"The patient can see who verified their credential and when."
[Show Patient Dashboard → Verification History]

**Closing:**
"All actions are recorded on the blockchain, creating an immutable audit trail. In production, we'd add Zero-Knowledge Proofs to protect medical privacy."

---

## Performance Notes

- **Transaction Time:** 1-2 seconds on local network
- **Gas Cost:** Free on local network (test ETH)
- **File Upload:** < 1 second for documents under 5MB
- **IPFS:** Simulated (instant)

---

## Security Notes

⚠️ **This is a DEMO system. For production:**

1. Use real IPFS node (not simulated)
2. Implement proper access control
3. Add encryption for sensitive data
4. Use production-grade ZKP library
5. Audit smart contracts
6. Implement rate limiting
7. Add proper error handling
8. Use secure key management
9. Implement proper authentication
10. Add monitoring and logging

---

## Congratulations! 🎉

You've successfully built and tested a complete blockchain-based health identity system!

**What you've learned:**
- Smart contract development with Solidity
- Blockchain interaction with ethers.js v6
- MetaMask integration
- Role-based access control
- Trust score management
- Verification logging
- File upload and hashing
- IPFS integration (simulated)
- React frontend development

**Next:** We'll add Zero-Knowledge Proofs for privacy-preserving verification!
