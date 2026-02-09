# Dynamic Wallet Integration Setup

## What Changed

Dynamic wallet connector is now the first layer for wallet connections. Users can connect via:
- MetaMask
- WalletConnect
- Coinbase Wallet
- Email/Social login

All transactions still go through MetaMask (or chosen wallet) - Dynamic just provides the connection UI.

## Setup Steps

### 1. Get Dynamic Environment ID

1. Go to https://app.dynamic.xyz/
2. Sign up for free account
3. Create a new project
4. Copy your Environment ID from dashboard

### 2. Configure Environment ID

Open `frontend/.env.local` and replace:
```
VITE_DYNAMIC_ENVIRONMENT_ID=your_actual_environment_id_here
```

### 3. Install Dependencies

```bash
cd frontend
npm install
```

### 4. Run the Application

```bash
# Terminal 1: Start Hardhat node
npm run node

# Terminal 2: Deploy contracts
npm run deploy

# Terminal 3: Start backend
npm run backend

# Terminal 4: Start frontend
npm run frontend
```

## What Still Works the Same

- ✅ MetaMask handles all transaction signing
- ✅ Smart contracts unchanged
- ✅ Backend unchanged
- ✅ All role detection works the same
- ✅ Hardhat local network (Chain ID: 31337)

## Benefits

- Better UX with professional wallet connection UI
- Support for multiple wallet types
- Email/social login for non-crypto users
- Easy wallet switching

## Troubleshooting

**Issue**: "Invalid environment ID"
- Solution: Make sure you added your Dynamic environment ID to `.env.local`

**Issue**: Wallet not connecting
- Solution: Ensure you're on Hardhat Local network (Chain ID: 31337)

**Issue**: Transactions failing
- Solution: MetaMask still needs to be configured with Hardhat network
