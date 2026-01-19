# Blockchain-Based Health Identity & Credential Verification System

## Prerequisites

- Node.js v18.x
- MetaMask browser extension
- Git

## Installation

```bash
# Install dependencies
npm install

# Install frontend dependencies (we'll do this later)
cd frontend && npm install && cd ..
```

## Running the System

### 1. Start Hardhat Local Blockchain
```bash
npm run node
```
Keep this terminal running. You'll see 20 test accounts with private keys.

### 2. Deploy Smart Contracts (New Terminal)
```bash
npm run deploy
```
Save the contract address shown in the output.

### 3. Start Backend Server (New Terminal)
```bash
npm run backend
```
Backend runs on http://localhost:3001

### 4. Start Frontend (New Terminal)
```bash
npm run frontend
```
Frontend runs on http://localhost:5173

## MetaMask Setup

1. Open MetaMask
2. Add Network:
   - Network Name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 31337
   - Currency Symbol: ETH

3. Import Test Accounts:
   - Copy private key from Hardhat node terminal
   - MetaMask → Import Account → Paste private key

## Project Structure

```
├── contracts/          # Solidity smart contracts
├── scripts/           # Deployment scripts
├── backend/           # Express.js backend (file upload, IPFS)
├── frontend/          # React frontend
├── circuits/          # Circom ZKP circuits
└── test/             # Smart contract tests
```

## System Roles

- **Admin**: First account that deploys contract
- **Hospital**: Registered by admin, issues credentials
- **Patient**: Receives and owns credentials
- **Verifier**: Requests and verifies proofs

## Development Notes

- Hardhat blockchain resets when you restart the node
- All blockchain writes require MetaMask signature
- Backend NEVER writes to blockchain
- Switching MetaMask account = switching user
