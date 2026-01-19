# SYSTEM ARCHITECTURE DIAGRAMS

## 1. High-Level System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER LAYER                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │  Admin   │  │ Hospital │  │ Patient  │  │ Verifier │       │
│  │  (Web)   │  │  (Web)   │  │  (Web)   │  │  (Web)   │       │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘       │
│       │             │              │             │              │
│       └─────────────┴──────────────┴─────────────┘              │
│                          │                                       │
└──────────────────────────┼───────────────────────────────────────┘
                           │
                      MetaMask
                           │
┌──────────────────────────┼───────────────────────────────────────┐
│                   BLOCKCHAIN LAYER                               │
│                          │                                       │
│  ┌───────────────────────▼────────────────────────────────┐    │
│  │      HealthCredentialSystem Smart Contract             │    │
│  │  ┌──────────────────────────────────────────────────┐  │    │
│  │  │  State Variables:                                │  │    │
│  │  │  - hospitals[]                                   │  │    │
│  │  │  - credentials[]                                 │  │    │
│  │  │  - verificationLogs[]                            │  │    │
│  │  │  - trustScores[]                                 │  │    │
│  │  └──────────────────────────────────────────────────┘  │    │
│  │  ┌──────────────────────────────────────────────────┐  │    │
│  │  │  Functions:                                      │  │    │
│  │  │  - registerHospital()                            │  │    │
│  │  │  - issueCredential()                             │  │    │
│  │  │  - revokeCredential()                            │  │    │
│  │  │  - verifyCredential()                            │  │    │
│  │  │  - submitFeedback()                              │  │    │
│  │  └──────────────────────────────────────────────────┘  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  Hardhat Local Network (Chain ID: 31337)                       │
└──────────────────────────────────────────────────────────────────┘
                           │
┌──────────────────────────┼───────────────────────────────────────┐
│                    BACKEND LAYER                                 │
│  ┌───────────────────────▼────────────────────────────────┐    │
│  │              Express.js Server                         │    │
│  │  ┌──────────────────────────────────────────────────┐  │    │
│  │  │  Endpoints:                                      │  │    │
│  │  │  POST /api/upload          (file upload)        │  │    │
│  │  │  POST /api/hash-credential (hash generation)    │  │    │
│  │  │  POST /api/poseidon-hash   (ZK hash)            │  │    │
│  │  │  GET  /api/ipfs/:hash      (file retrieval)     │  │    │
│  │  └──────────────────────────────────────────────────┘  │    │
│  │  ┌──────────────────────────────────────────────────┐  │    │
│  │  │  Services:                                       │  │    │
│  │  │  - Multer (file upload)                          │  │    │
│  │  │  - SHA-256 hashing                               │  │    │
│  │  │  - IPFS simulation                               │  │    │
│  │  └──────────────────────────────────────────────────┘  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  Port: 3001                                                     │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. Credential Issuance Flow

```
Hospital                Backend              Blockchain           Patient
   │                       │                     │                  │
   │ 1. Upload Document    │                     │                  │
   ├──────────────────────>│                     │                  │
   │                       │                     │                  │
   │                       │ 2. Hash File        │                  │
   │                       │    (SHA-256)        │                  │
   │                       │                     │                  │
   │                       │ 3. Upload to IPFS   │                  │
   │                       │    (simulated)      │                  │
   │                       │                     │                  │
   │ 4. Return Hashes      │                     │                  │
   │<──────────────────────┤                     │                  │
   │                       │                     │                  │
   │ 5. issueCredential()  │                     │                  │
   │   (via MetaMask)      │                     │                  │
   ├───────────────────────┼────────────────────>│                  │
   │                       │                     │                  │
   │                       │  6. Store on-chain  │                  │
   │                       │     - credentialId  │                  │
   │                       │     - patientAddr   │                  │
   │                       │     - ipfsHash      │                  │
   │                       │     - dataHash      │                  │
   │                       │     - expiry        │                  │
   │                       │                     │                  │
   │                       │  7. Emit Event      │                  │
   │                       │     CredentialIssued│                  │
   │                       │                     ├─────────────────>│
   │                       │                     │  8. Notification │
   │                       │                     │                  │
   │ 9. Confirmation       │                     │                  │
   │<──────────────────────┼─────────────────────┤                  │
   │                       │                     │                  │
```

---

## 3. Zero-Knowledge Proof Flow

```
Patient                                                    Verifier
   │                                                          │
   │ 1. Get Credential from Blockchain                       │
   │    - credentialId                                       │
   │    - hospitalId                                         │
   │    - claimValue                                         │
   │    - status, expiry                                     │
   │                                                          │
   │ 2. Generate ZK Proof (Client-Side)                      │
   │    ┌─────────────────────────────────┐                 │
   │    │ Private Inputs:                 │                 │
   │    │ - credentialId                  │                 │
   │    │ - hospitalTrustScore            │                 │
   │    │ - claimValue                    │                 │
   │    │ - expiresAt                     │                 │
   │    │ - status                        │                 │
   │    └─────────────────────────────────┘                 │
   │              │                                          │
   │              ▼                                          │
   │    ┌─────────────────────────────────┐                 │
   │    │ ZK Circuit Checks:              │                 │
   │    │ ✓ status == ACTIVE              │                 │
   │    │ ✓ expiresAt >= now              │                 │
   │    │ ✓ trustScore >= threshold       │                 │
   │    │ ✓ hash(claim) == claimHash      │                 │
   │    └─────────────────────────────────┘                 │
   │              │                                          │
   │              ▼                                          │
   │    ┌─────────────────────────────────┐                 │
   │    │ Output:                         │                 │
   │    │ - proof (pi_a, pi_b, pi_c)      │                 │
   │    │ - publicSignals                 │                 │
   │    │   [claimHash, minTrust, time]   │                 │
   │    └─────────────────────────────────┘                 │
   │                                                          │
   │ 3. Send Proof (NOT private inputs!)                     │
   ├─────────────────────────────────────────────────────────>│
   │                                                          │
   │                                    4. Verify Proof       │
   │                                       (Client-Side)      │
   │                                    ┌──────────────────┐  │
   │                                    │ Inputs:          │  │
   │                                    │ - proof          │  │
   │                                    │ - publicSignals  │  │
   │                                    │ - verificationKey│  │
   │                                    └──────────────────┘  │
   │                                              │           │
   │                                              ▼           │
   │                                    ┌──────────────────┐  │
   │                                    │ Result:          │  │
   │                                    │ ✅ VALID or      │  │
   │                                    │ ❌ INVALID       │  │
   │                                    └──────────────────┘  │
   │                                                          │
   │                                    5. Verifier Learns:   │
   │                                       ✅ Credential valid│
   │                                       ✅ Trust score OK  │
   │                                       ✅ Not expired     │
   │                                       ✅ Not revoked     │
   │                                       ❌ NO identity     │
   │                                       ❌ NO hospital     │
   │                                       ❌ NO dates        │
   │                                                          │
```

---

## 4. Trust Score Update Flow

```
Initial State:
┌──────────────────────────────────────┐
│ Hospital: City General               │
│ Trust Score: 80                      │
│ Total Issued: 0                      │
│ Total Revoked: 0                     │
└──────────────────────────────────────┘

Action: Issue Credential
┌──────────────────────────────────────┐
│ Hospital: City General               │
│ Trust Score: 80 (no change)          │
│ Total Issued: 1 (+1)                 │
│ Total Revoked: 0                     │
└──────────────────────────────────────┘

Action: Positive Feedback
┌──────────────────────────────────────┐
│ Hospital: City General               │
│ Trust Score: 82 (+2)                 │
│ Total Issued: 1                      │
│ Total Revoked: 0                     │
└──────────────────────────────────────┘

Action: Revoke Credential
┌──────────────────────────────────────┐
│ Hospital: City General               │
│ Trust Score: 77 (-5)                 │
│ Total Issued: 1                      │
│ Total Revoked: 1 (+1)                │
└──────────────────────────────────────┘

Action: Negative Feedback
┌──────────────────────────────────────┐
│ Hospital: City General               │
│ Trust Score: 74 (-3)                 │
│ Total Issued: 1                      │
│ Total Revoked: 1                     │
└──────────────────────────────────────┘
```

---

## 5. Role-Based Access Control

```
┌─────────────────────────────────────────────────────────────┐
│                         ADMIN                                │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Can:                                                  │  │
│  │ ✅ registerHospital(address, name)                    │  │
│  │ ✅ suspendHospital(hospitalId)                        │  │
│  │ ✅ activateHospital(hospitalId)                       │  │
│  │                                                       │  │
│  │ Cannot:                                               │  │
│  │ ❌ issueCredential()                                  │  │
│  │ ❌ revokeCredential()                                 │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                        HOSPITAL                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Can:                                                  │  │
│  │ ✅ issueCredential(patient, type, hash, ...)          │  │
│  │ ✅ revokeCredential(credentialId)                     │  │
│  │                                                       │  │
│  │ Cannot:                                               │  │
│  │ ❌ registerHospital()                                 │  │
│  │ ❌ suspendHospital()                                  │  │
│  │ ❌ Revoke other hospital's credentials                │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                         PATIENT                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Can:                                                  │  │
│  │ ✅ getPatientCredentials(address)                     │  │
│  │ ✅ getCredential(credentialId)                        │  │
│  │ ✅ getVerificationLogs(credentialId)                  │  │
│  │ ✅ Generate ZK proofs (off-chain)                     │  │
│  │                                                       │  │
│  │ Cannot:                                               │  │
│  │ ❌ issueCredential()                                  │  │
│  │ ❌ revokeCredential()                                 │  │
│  │ ❌ Modify credentials                                 │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                        VERIFIER                              │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Can:                                                  │  │
│  │ ✅ verifyCredential(credentialId, purpose)            │  │
│  │ ✅ submitFeedback(hospitalId, isPositive)             │  │
│  │ ✅ Verify ZK proofs (off-chain)                       │  │
│  │                                                       │  │
│  │ Cannot:                                               │  │
│  │ ❌ issueCredential()                                  │  │
│  │ ❌ revokeCredential()                                 │  │
│  │ ❌ registerHospital()                                 │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 6. Data Storage Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    BLOCKCHAIN (On-Chain)                     │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Stored:                                               │  │
│  │ ✅ Credential metadata                                │  │
│  │ ✅ IPFS hash (pointer to document)                    │  │
│  │ ✅ Data hash (for ZKP verification)                   │  │
│  │ ✅ Hospital trust scores                              │  │
│  │ ✅ Verification logs                                  │  │
│  │ ✅ Timestamps                                         │  │
│  │                                                       │  │
│  │ NOT Stored:                                           │  │
│  │ ❌ Raw medical documents                              │  │
│  │ ❌ Sensitive health data                              │  │
│  │ ❌ Personal identifiable information (beyond address) │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                      IPFS (Off-Chain)                        │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Stored:                                               │  │
│  │ ✅ Medical documents (PDFs, images)                   │  │
│  │ ✅ Encrypted files                                    │  │
│  │ ✅ Large data files                                   │  │
│  │                                                       │  │
│  │ Access:                                               │  │
│  │ 🔑 Via IPFS hash from blockchain                      │  │
│  │ 🔑 Decentralized retrieval                            │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   CLIENT (Browser Memory)                    │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Stored:                                               │  │
│  │ ✅ ZK proofs (temporary)                              │  │
│  │ ✅ Private keys (MetaMask)                            │  │
│  │ ✅ UI state                                           │  │
│  │                                                       │  │
│  │ NOT Stored:                                           │  │
│  │ ❌ No persistent storage                              │  │
│  │ ❌ No cookies/localStorage for sensitive data         │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. Security Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    LAYER 1: Cryptography                     │
│  - SHA-256 hashing                                          │
│  - ECDSA signatures (MetaMask)                              │
│  - Zero-Knowledge Proofs                                    │
│  - Poseidon hash (ZK-friendly)                              │
└─────────────────────────────────────────────────────────────┘
                           ▲
┌─────────────────────────────────────────────────────────────┐
│                 LAYER 2: Smart Contract Logic                │
│  - Access control modifiers                                 │
│  - Input validation                                         │
│  - State consistency checks                                 │
│  - Event logging                                            │
└─────────────────────────────────────────────────────────────┘
                           ▲
┌─────────────────────────────────────────────────────────────┐
│                  LAYER 3: Blockchain Consensus               │
│  - Immutability                                             │
│  - Distributed ledger                                       │
│  - Transaction ordering                                     │
│  - Finality guarantees                                      │
└─────────────────────────────────────────────────────────────┘
                           ▲
┌─────────────────────────────────────────────────────────────┐
│                   LAYER 4: Application Logic                 │
│  - Frontend validation                                      │
│  - Backend sanitization                                     │
│  - Error handling                                           │
│  - User authentication (MetaMask)                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 8. Complete Transaction Flow

```
User Action: Hospital Issues Credential

1. Frontend (React)
   │
   ├─> User fills form
   ├─> Uploads document
   │
2. Backend (Express)
   │
   ├─> Receives file
   ├─> Generates SHA-256 hash
   ├─> Uploads to IPFS (simulated)
   ├─> Returns: { ipfsHash, fileHash }
   │
3. Frontend (React)
   │
   ├─> Receives hashes
   ├─> Generates credential hash
   ├─> Calls contract.issueCredential()
   │
4. MetaMask
   │
   ├─> Popup appears
   ├─> User reviews transaction
   ├─> User signs with private key
   ├─> Sends to blockchain
   │
5. Blockchain (Hardhat)
   │
   ├─> Validates signature
   ├─> Checks access control
   ├─> Executes smart contract
   ├─> Updates state
   ├─> Emits CredentialIssued event
   ├─> Returns transaction receipt
   │
6. Frontend (React)
   │
   ├─> Receives confirmation
   ├─> Listens for event
   ├─> Updates UI
   ├─> Shows success message
   │
7. Patient Wallet
   │
   └─> Receives notification
       └─> Credential appears in wallet
```

---

These diagrams provide a visual understanding of how all components interact in the system!
