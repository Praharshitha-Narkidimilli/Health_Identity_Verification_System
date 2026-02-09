# Blockchain-Based Health Identity & Credential Verification System

## 🎯 Project Overview

A decentralized healthcare credential management system built on Ethereum blockchain with Zero-Knowledge Proof (ZKP) verification capabilities. The system enables hospitals to issue verifiable health credentials to patients while preserving privacy through cryptographic proofs.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React + Vite)                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Admin   │  │ Hospital │  │ Patient  │  │ Verifier │   │
│  │Dashboard │  │Dashboard │  │Dashboard │  │Dashboard │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│              Dynamic Wallet Connector (Layer 1)              │
│  Supports: MetaMask, WalletConnect, Coinbase, Email/Social  │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                   MetaMask (Layer 2)                         │
│              Transaction Signing & Execution                 │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│              Hardhat Local Blockchain (Chain ID: 31337)      │
│                  Smart Contract Deployment                   │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│         HealthCredentialSystem Smart Contract (Solidity)     │
│  - Hospital Registration  - Credential Issuance              │
│  - Trust Score Management - Verification Logging             │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                Backend (Express.js + IPFS)                   │
│  - File Upload  - IPFS Storage  - Hash Generation           │
└─────────────────────────────────────────────────────────────┘
```

## 📋 Prerequisites

- **Node.js**: v18.x or higher
- **MetaMask**: Browser extension installed
- **Git**: For cloning the repository
- **Dynamic Account**: Free account at https://app.dynamic.xyz/ (for wallet connector)

## 🚀 Installation & Setup

### 1. Clone Repository
```bash
git clone <repository-url>
cd Identity\ Verification
```

### 2. Install Dependencies
```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### 3. Configure Dynamic Wallet Connector

#### Get Dynamic Environment ID:
1. Visit https://app.dynamic.xyz/
2. Sign up for free account
3. Create new project
4. Copy your Environment ID from dashboard

#### Configure Environment:
Create `frontend/.env.local`:
```env
VITE_DYNAMIC_ENVIRONMENT_ID=your_environment_id_here
```

### 4. Start the System

**Terminal 1 - Hardhat Blockchain:**
```bash
npm run node
```
Keep this running. You'll see 20 test accounts with private keys.

**Terminal 2 - Deploy Smart Contracts:**
```bash
npm run deploy
```
Save the contract address and deployer address from output.

**Terminal 3 - Backend Server:**
```bash
npm run backend
```
Backend runs on http://localhost:3001

**Terminal 4 - Frontend:**
```bash
npm run frontend
```
Frontend runs on http://localhost:5173

### 5. MetaMask Configuration

#### Add Hardhat Local Network:
1. Open MetaMask
2. Click network dropdown → "Add Network"
3. Enter details:
   - **Network Name**: Hardhat Local
   - **RPC URL**: http://127.0.0.1:8545
   - **Chain ID**: 31337
   - **Currency Symbol**: ETH

#### Import Test Accounts:
From Hardhat node terminal output, copy private keys:

**Account #0 (Admin):**
- Address: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- Private Key: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
- Role: Admin (contract deployer)

**Account #1 (Hospital):**
- Address: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
- Private Key: `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`
- Role: Hospital (after admin registration)

**Account #2 (Patient):**
- Address: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`
- Private Key: `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a`
- Role: Patient (after receiving credentials)

**Account #3 (Verifier):**
- Address: `0x90F79bf6EB2c4f870365E785982E1f101E93b906`
- Private Key: `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6`
- Role: Verifier (default for any account)

**To Import:**
1. MetaMask → Click account icon → "Import Account"
2. Paste private key
3. Repeat for all 4 accounts

## 🎭 System Roles & Workflows

### 1. Admin Role (Account #0)

**Capabilities:**
- Register hospitals
- Suspend/activate hospitals
- View all hospitals
- Manage system

**Workflow:**
1. Connect with Account #0 (deployer address)
2. Admin Dashboard appears automatically
3. Register Hospital:
   - Enter Account #1 address: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
   - Enter hospital name: "City General Hospital"
   - Click "Register Hospital"
   - Approve MetaMask transaction
4. Hospital is now registered with initial trust score of 80

### 2. Hospital Role (Account #1)

**Capabilities:**
- Issue health credentials to patients
- Upload medical documents to IPFS
- Revoke credentials
- View issued credentials

**Workflow:**
1. Switch MetaMask to Account #1
2. Page reloads → Hospital Dashboard appears
3. Issue Credential:
   - **Patient Address**: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` (Account #2)
   - **Credential Type**: Select (FITNESS/VACCINATION/DISCHARGE)
   - **Claim Value**: e.g., "FIT_TO_FLY"
   - **Upload Document**: Select PDF/image file
   - **Expiry Date**: Select future date
   - Click "Issue Credential"
   - Approve MetaMask transaction
4. Credential is stored on blockchain + document on IPFS

### 3. Patient Role (Account #2)

**Capabilities:**
- View all owned credentials
- Generate Zero-Knowledge Proofs
- View verification history
- Share proofs with verifiers

**Workflow:**
1. Switch MetaMask to Account #2
2. Page reloads → Patient Dashboard appears
3. View Credentials:
   - See all credentials issued to this address
   - View details: Hospital, Type, Claim, Status
4. Generate ZK Proof:
   - Click "View Details" on a credential
   - Click "Generate Zero-Knowledge Proof"
   - Wait 2 seconds (simulated ZKP generation)
   - Click "Copy Proof to Clipboard"
   - Share proof with verifier (via email, QR code, etc.)

### 4. Verifier Role (Account #3 or any account)

**Capabilities:**
- Verify credentials by ID (regular verification)
- Verify Zero-Knowledge Proofs (privacy-preserving)
- Submit feedback on hospitals
- View credential details

**Workflow - Regular Verification:**
1. Switch MetaMask to Account #3
2. Page reloads → Verifier Dashboard appears
3. Enter Credential ID (e.g., 1)
4. Enter Purpose: "Travel Clearance"
5. Click "Verify Credential"
6. Approve MetaMask transaction
7. See full credential details + validation result
8. Trust score increases by +1 if valid

**Workflow - ZK Proof Verification:**
1. Click "Show ZK Proof Verification"
2. Paste proof JSON (received from patient)
3. Click "Verify ZK Proof"
4. Result shows:
   - ✅ Valid: Credential verified without revealing patient identity
   - ❌ Invalid: Proof tampered or credential invalid
5. Optionally log verification on blockchain
6. Trust score: +1 if valid, -2 if invalid

## 🔐 Zero-Knowledge Proof System

### What is ZKP?
Zero-Knowledge Proofs allow verification of credentials without revealing sensitive information.

### What ZKP Reveals:
- ✅ Credential is valid
- ✅ Credential is not revoked
- ✅ Credential is not expired
- ✅ Hospital trust score ≥ threshold
- ✅ Specific claim is true (e.g., "FIT_TO_FLY")

### What ZKP Hides:
- ❌ Patient identity (wallet address)
- ❌ Hospital name
- ❌ Exact trust score
- ❌ Issuance date
- ❌ Expiry date
- ❌ Medical details
- ❌ Credential ID

### ZKP Verification Process:
1. **Patient** generates proof (2 seconds)
2. Proof contains cryptographic signature
3. **Verifier** receives proof JSON
4. Verifier validates:
   - Proof structure (pi_a, pi_b, pi_c components)
   - Signature integrity (detects tampering)
   - Public signals (claim hash, trust threshold)
   - Timestamp validity
5. Result: Valid or Invalid

### Tampering Detection:
- Changing ANY character in proof → Signature mismatch → Invalid
- Changing public signals → Signature mismatch → Invalid
- Old proof format (no signature) → Rejected

## 📊 Trust Score System

### Initial Score:
- New hospitals start with trust score: **80/100**

### Score Changes:

**Increases (+):**
- Valid credential verification: **+1**
- Valid ZK proof verification: **+1**
- Positive feedback: **+2**
- Maximum score: **95**

**Decreases (-):**
- Invalid credential verification: **-2**
- Invalid ZK proof verification: **-2**
- Credential revocation: **-5**
- Negative feedback: **-3**
- Minimum score: **0**

### Score Impact:
- High trust (≥70): Green indicator
- Medium trust (50-69): Yellow indicator
- Low trust (<50): Red indicator

## 🗂️ Project Structure

```
Identity Verification/
├── contracts/
│   └── HealthCredentialSystem.sol      # Main smart contract
├── scripts/
│   └── deploy.js                        # Deployment script
├── test/
│   └── HealthCredentialSystem.test.js  # Contract tests
├── backend/
│   ├── server.js                        # Express server
│   └── uploads/                         # Temporary file storage
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminDashboard.jsx       # Admin UI
│   │   │   ├── HospitalDashboard.jsx    # Hospital UI
│   │   │   ├── PatientDashboard.jsx     # Patient UI
│   │   │   └── VerifierDashboard.jsx    # Verifier UI
│   │   ├── utils/
│   │   │   ├── blockchain.js            # Web3 utilities
│   │   │   └── zkp.js                   # ZKP generation/verification
│   │   ├── config/
│   │   │   ├── contract.json            # Contract address
│   │   │   └── HealthCredentialSystem.json # Contract ABI
│   │   ├── App.jsx                      # Main app component
│   │   └── main.jsx                     # Entry point with Dynamic
│   ├── .env.local                       # Dynamic environment ID
│   └── package.json
├── hardhat.config.js                    # Hardhat configuration
├── package.json                         # Root dependencies
├── README.md                            # Basic setup guide
└── PROJECT_DOCUMENTATION.md             # This file
```

## 🔄 Complete User Flow Example

### Scenario: Patient needs travel clearance

**Step 1: Admin Setup (One-time)**
```
Account #0 (Admin) → Register Hospital (Account #1)
```

**Step 2: Hospital Issues Credential**
```
Account #1 (Hospital) → Issue FITNESS credential to Account #2
- Claim: "FIT_TO_FLY"
- Upload: Medical certificate PDF
- Expiry: 30 days from now
→ Credential ID: 1 created
```

**Step 3: Patient Generates Proof**
```
Account #2 (Patient) → View Credential #1 → Generate ZK Proof
→ Proof JSON copied to clipboard
```

**Step 4: Patient Shares Proof**
```
Patient sends proof JSON to airline (verifier) via email
```

**Step 5: Verifier Validates**
```
Account #3 (Verifier) → Paste proof → Verify
→ Result: ✅ Valid (without knowing patient identity)
→ Hospital trust score: 80 → 81
```

**Step 6: Verification History**
```
Account #2 (Patient) → View verification history
→ Shows: Verifier 0x90F7...b906 verified on [date] - Valid
```

## 🛠️ Technical Implementation Details

### Smart Contract Functions

**Admin Functions:**
- `registerHospital(address, string)` - Register new hospital
- `suspendHospital(uint256)` - Suspend hospital
- `activateHospital(uint256)` - Reactivate hospital

**Hospital Functions:**
- `issueCredential(address, type, ipfsHash, dataHash, expiry, claim)` - Issue credential
- `revokeCredential(uint256)` - Revoke credential

**Verifier Functions:**
- `verifyCredential(uint256, string)` - Regular verification
- `logZKVerification(uint256, string, bool)` - Log ZK verification result
- `submitFeedback(uint256, bool)` - Submit hospital feedback

**View Functions:**
- `getHospitalInfo(uint256)` - Get hospital details
- `getCredential(uint256)` - Get credential details
- `getPatientCredentials(address)` - Get all patient credentials
- `getVerificationLogs(uint256)` - Get verification history
- `isAdmin(address)` - Check if address is admin
- `isHospital(address)` - Check if address is hospital

### Frontend Technologies

**Core:**
- React 18.2.0
- Vite 5.0.8
- Ethers.js 6.9.0

**Wallet Integration:**
- @dynamic-labs/sdk-react-core 3.9.13
- @dynamic-labs/ethereum 3.9.13

**Features:**
- Dynamic wallet connector (multi-wallet support)
- MetaMask transaction signing
- IPFS document storage
- ZKP generation and verification
- Real-time blockchain state updates

### Backend Technologies

**Stack:**
- Express.js
- Multer (file upload)
- IPFS HTTP Client
- Ethers.js (hash generation)

**Endpoints:**
- `POST /api/upload` - Upload document to IPFS
- `POST /api/hash-credential` - Generate credential hash

### Blockchain Configuration

**Network:** Hardhat Local
- Chain ID: 31337
- RPC URL: http://127.0.0.1:8545
- Block Time: Instant
- Gas Price: 0 (free transactions)
- Accounts: 20 pre-funded accounts (10000 ETH each)

## 🧪 Testing

### Run Smart Contract Tests
```bash
npx hardhat test
```

### Test Coverage
- Hospital registration
- Credential issuance
- Credential revocation
- Verification logging
- Trust score updates
- Access control

### Manual Testing Checklist

**Admin Tests:**
- [ ] Register hospital with valid address
- [ ] Register hospital with invalid address (should fail)
- [ ] Suspend active hospital
- [ ] Activate suspended hospital
- [ ] Non-admin tries to register hospital (should fail)

**Hospital Tests:**
- [ ] Issue credential to patient
- [ ] Issue credential with past expiry (should fail)
- [ ] Revoke own credential
- [ ] Revoke other hospital's credential (should fail)
- [ ] Non-hospital tries to issue credential (should fail)

**Patient Tests:**
- [ ] View all owned credentials
- [ ] Generate ZK proof for active credential
- [ ] Generate ZK proof for revoked credential
- [ ] View verification history

**Verifier Tests:**
- [ ] Verify valid credential (regular)
- [ ] Verify expired credential (should show invalid)
- [ ] Verify valid ZK proof
- [ ] Verify tampered ZK proof (should fail)
- [ ] Submit positive feedback
- [ ] Submit negative feedback

**ZKP Tests:**
- [ ] Generate proof → Verify → Should pass
- [ ] Change pi_a[0] → Verify → Should fail (signature mismatch)
- [ ] Change pi_c[0] → Verify → Should fail (signature mismatch)
- [ ] Change publicSignals[0] → Verify → Should fail (signature mismatch)
- [ ] Use old proof format (no signature) → Should fail (missing signature)

## 🔒 Security Features

### Smart Contract Security
- Access control modifiers (onlyAdmin, onlyHospital)
- Input validation (address checks, timestamp validation)
- Status checks (credential active/revoked/expired)
- Reentrancy protection (not needed for current functions)

### Frontend Security
- Private keys never exposed
- All transactions require MetaMask approval
- IPFS hashes stored on-chain (immutable)
- ZKP signature verification (tamper detection)

### Privacy Features
- Zero-Knowledge Proofs hide patient identity
- Verifiers see only necessary information
- Medical documents stored off-chain (IPFS)
- Blockchain stores only hashes and metadata

## 🐛 Troubleshooting

### Issue: "Contract not deployed"
**Solution:**
1. Check Hardhat node is running
2. Run `npm run deploy`
3. Refresh frontend

### Issue: "Wrong network" error
**Solution:**
1. Open MetaMask
2. Switch to "Hardhat Local" network
3. Refresh page

### Issue: Dynamic wallet not connecting
**Solution:**
1. Check `.env.local` has correct Environment ID
2. Clear browser cache
3. Refresh page

### Issue: Account switch doesn't update role
**Solution:**
1. Page should auto-reload on account switch
2. If not, manually refresh browser
3. Check console for errors

### Issue: ZK proof verification always shows valid
**Solution:**
1. Generate NEW proof (after latest code update)
2. Old proofs don't have signature field
3. New proofs have signature for tamper detection

### Issue: Trust score not updating
**Solution:**
1. Check contract was redeployed with new `logZKVerification(uint256, string, bool)` signature
2. Old contract had `logZKVerification(uint256, string)` without bool parameter
3. Redeploy: Stop node → `npm run node` → `npm run deploy`

### Issue: Verification history shows all "Valid"
**Solution:**
- Old entries from before contract update remain in blockchain
- New verifications after redeployment will show correct Valid/Invalid status
- Blockchain history is immutable (old entries can't be changed)

## 📈 Future Enhancements

### Planned Features
- [ ] Real Circom ZKP circuits (replace simulation)
- [ ] Multi-chain support (Polygon, Arbitrum)
- [ ] QR code proof sharing
- [ ] Mobile app (React Native)
- [ ] Credential expiry notifications
- [ ] Batch credential issuance
- [ ] Advanced analytics dashboard
- [ ] Credential templates
- [ ] Multi-signature admin operations

### Production Considerations
- [ ] Use real IPFS node (not local)
- [ ] Implement proper key management
- [ ] Add rate limiting
- [ ] Implement caching layer
- [ ] Add monitoring and logging
- [ ] Security audit
- [ ] Gas optimization
- [ ] Upgrade to mainnet/testnet

## 📚 Additional Resources

### Documentation
- Hardhat: https://hardhat.org/docs
- Ethers.js: https://docs.ethers.org/v6/
- Dynamic: https://docs.dynamic.xyz/
- IPFS: https://docs.ipfs.tech/
- Circom (ZKP): https://docs.circom.io/

### Learning Resources
- Solidity: https://docs.soliditylang.org/
- Zero-Knowledge Proofs: https://zkp.science/
- Web3 Development: https://ethereum.org/en/developers/

## 👥 Support

### Getting Help
1. Check this documentation
2. Review troubleshooting section
3. Check browser console for errors
4. Check Hardhat node terminal for blockchain errors
5. Check backend terminal for API errors

### Common Commands
```bash
# Restart everything
npm run node      # Terminal 1
npm run deploy    # Terminal 2
npm run backend   # Terminal 3
npm run frontend  # Terminal 4

# Clean restart (fresh blockchain)
# Stop all terminals, then restart

# Check contract deployment
cat frontend/src/config/contract.json

# View Hardhat accounts
npx hardhat accounts
```

## 📝 License

This project is for educational purposes. Use at your own risk in production environments.

## 🎓 Educational Notes

This is a **demonstration project** showing:
- Blockchain-based credential management
- Zero-Knowledge Proof concepts
- Decentralized identity systems
- Smart contract development
- Web3 frontend integration

**Important:** 
- ZKP implementation is simulated (not cryptographically secure)
- Use real ZKP libraries (Circom + SnarkJS) for production
- Hardhat local network is for development only
- Deploy to testnet/mainnet for real use

---

**Version:** 1.0.0  
**Last Updated:** January 2025  
**Status:** ✅ Fully Functional Development System
