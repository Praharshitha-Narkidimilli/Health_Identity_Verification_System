# ✅ STARTUP CHECKLIST

## Before You Start

### Prerequisites Installed?
- [ ] Node.js v18.x (`node --version`)
- [ ] npm (`npm --version`)
- [ ] MetaMask browser extension
- [ ] Git (optional)

---

## Installation Steps

### 1. Install Root Dependencies
```bash
npm install
```
**Expected output:** 
- ✓ Installed hardhat
- ✓ Installed ethers
- ✓ Installed express
- ✓ No errors

**If errors:** Delete `node_modules` and `package-lock.json`, run again

---

### 2. Install Frontend Dependencies
```bash
cd frontend
npm install
cd ..
```
**Expected output:**
- ✓ Installed react
- ✓ Installed vite
- ✓ Installed ethers
- ✓ No errors

---

### 3. Compile Smart Contract
```bash
npx hardhat compile
```
**Expected output:**
```
Compiled 1 Solidity file successfully
```

**If errors:**
- Check `contracts/HealthCredentialSystem.sol` exists
- Check `hardhat.config.js` exists
- Run `npm install` again

---

## Starting the System

### Terminal 1: Blockchain
```bash
npm run node
```

**Expected output:**
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/

Accounts
========
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
...
```

**Action Required:**
- [ ] Keep this terminal running
- [ ] Copy private keys for accounts #0, #1, #2, #3
- [ ] Save them somewhere safe (for MetaMask import)

**If errors:**
- Port 8545 already in use: Kill existing process
- Windows: `taskkill /F /IM node.exe`
- Mac/Linux: `killall node`

---

### Terminal 2: Deploy Contract
```bash
npm run deploy
```

**Expected output:**
```
🚀 Deploying HealthCredentialSystem...
✅ HealthCredentialSystem deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
📦 Contract data saved to frontend/src/config/
```

**Action Required:**
- [ ] Note the contract address
- [ ] Verify `frontend/src/config/contract.json` was created
- [ ] Verify `frontend/src/config/HealthCredentialSystem.json` was created

**If errors:**
- "Cannot find module": Run `npm install`
- "Network error": Check Terminal 1 is running
- "Compilation failed": Run `npx hardhat compile`

---

### Terminal 3: Backend Server
```bash
npm run backend
```

**Expected output:**
```
============================================================
🏥 Health Identity Backend Server
============================================================
✅ Server running on http://localhost:3001
📁 Upload directory: ...
🔐 IPFS: Simulated (for demo purposes)
```

**Action Required:**
- [ ] Keep this terminal running
- [ ] Test: Open http://localhost:3001/health in browser
- [ ] Should see: `{"status":"ok",...}`

**If errors:**
- Port 3001 in use: Change PORT in `backend/server.js`
- "Cannot find module": Run `npm install`

---

### Terminal 4: Frontend
```bash
cd frontend
npm run dev
```

**Expected output:**
```
  VITE v5.0.8  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

**Action Required:**
- [ ] Keep this terminal running
- [ ] Open http://localhost:5173 in browser
- [ ] Should see welcome screen

**If errors:**
- Port 5173 in use: Change port in `vite.config.js`
- "Cannot find module": Run `npm install` in frontend folder
- Blank page: Check browser console (F12)

---

## MetaMask Setup

### 1. Add Hardhat Network
- [ ] Open MetaMask
- [ ] Click network dropdown (top)
- [ ] Click "Add Network" → "Add a network manually"
- [ ] Fill in:
  - **Network Name:** Hardhat Local
  - **RPC URL:** http://127.0.0.1:8545
  - **Chain ID:** 31337
  - **Currency Symbol:** ETH
- [ ] Click "Save"
- [ ] Switch to "Hardhat Local" network

**Verification:**
- MetaMask should show "Hardhat Local" at top
- Balance should show 0 ETH (before importing accounts)

---

### 2. Import Test Accounts

**Account #0 (Admin):**
- [ ] MetaMask → Click account icon → "Import Account"
- [ ] Paste private key from Terminal 1 (Account #0)
- [ ] Click "Import"
- [ ] Rename to "Admin" (click account name)
- [ ] Should show 10000 ETH

**Account #1 (Hospital):**
- [ ] Repeat above with Account #1 private key
- [ ] Rename to "Hospital"

**Account #2 (Patient):**
- [ ] Repeat above with Account #2 private key
- [ ] Rename to "Patient"

**Account #3 (Verifier):**
- [ ] Repeat above with Account #3 private key
- [ ] Rename to "Verifier"

**Verification:**
- [ ] You have 4 accounts in MetaMask
- [ ] All show 10000 ETH
- [ ] All on "Hardhat Local" network

---

## First Connection Test

### 1. Open Frontend
- [ ] Go to http://localhost:5173
- [ ] Should see welcome screen with "Connect MetaMask to Start" button

### 2. Connect Wallet
- [ ] Click "Connect MetaMask to Start"
- [ ] MetaMask popup appears
- [ ] Click "Next" → "Connect"
- [ ] Page refreshes

### 3. Verify Connection
- [ ] Top right shows: "ADMIN" badge and address
- [ ] Dashboard shows: "👨‍💼 Admin Dashboard"
- [ ] Form shows: "Register New Hospital"

**If issues:**
- MetaMask not popping up: Check if MetaMask is unlocked
- Wrong network: Switch to "Hardhat Local" in MetaMask
- "Contract not deployed": Check Terminal 2 completed successfully
- Blank page: Check browser console (F12) for errors

---

## Quick Functionality Test

### Test 1: Register Hospital
- [ ] Connected as Admin
- [ ] Paste Account #1 address in "Hospital Wallet Address"
- [ ] Enter "City General Hospital" in "Hospital Name"
- [ ] Click "✅ Register Hospital"
- [ ] MetaMask popup appears
- [ ] Click "Confirm"
- [ ] Success message appears
- [ ] Hospital appears in table with Trust Score: 80

**If MetaMask doesn't popup:**
- Check MetaMask is unlocked
- Check you're on "Hardhat Local" network
- Check Terminal 1 (blockchain) is running
- Refresh page and try again

---

### Test 2: Switch Accounts
- [ ] Click MetaMask extension
- [ ] Switch to "Hospital" account
- [ ] Page auto-refreshes
- [ ] Dashboard changes to "🏥 Hospital Dashboard"
- [ ] Shows hospital stats (Trust Score: 80)

**If dashboard doesn't change:**
- Refresh page manually
- Check browser console for errors
- Verify account was imported correctly

---

## System Health Check

### All Systems Running?
- [ ] Terminal 1: Hardhat node (no errors)
- [ ] Terminal 2: Deploy completed (contract address shown)
- [ ] Terminal 3: Backend server (port 3001)
- [ ] Terminal 4: Frontend dev server (port 5173)

### MetaMask Configured?
- [ ] Network: "Hardhat Local" (Chain ID: 31337)
- [ ] 4 accounts imported (Admin, Hospital, Patient, Verifier)
- [ ] All accounts show 10000 ETH

### Frontend Working?
- [ ] http://localhost:5173 loads
- [ ] Can connect wallet
- [ ] Role detected correctly
- [ ] Dashboard renders

### Backend Working?
- [ ] http://localhost:3001/health returns JSON
- [ ] No errors in Terminal 3

### Smart Contract Working?
- [ ] Can register hospital (MetaMask popup)
- [ ] Transaction confirms
- [ ] Data appears on frontend

---

## Ready to Demo!

If all checkboxes are ✅, you're ready to follow the **COMPLETE_GUIDE.md** for the full demo walkthrough!

### Quick Demo Flow:
1. **Admin** registers hospital
2. **Hospital** issues credential to patient
3. **Patient** views credential and generates ZK proof
4. **Verifier** verifies proof (privacy-preserving)
5. **Verifier** does regular verification (compare)
6. **Verifier** submits feedback (trust score changes)
7. **Patient** checks verification history

---

## Common Issues & Quick Fixes

### "MetaMask not installed"
→ Install MetaMask browser extension

### "Wrong network"
→ Switch to "Hardhat Local" in MetaMask

### "Contract not deployed"
→ Run `npm run deploy` in Terminal 2

### "Nonce too high"
→ MetaMask → Settings → Advanced → Clear activity tab data

### "Port already in use"
→ Kill existing process and restart

### "Cannot find module"
→ Run `npm install` (root and frontend)

### "Transaction failed"
→ Check Terminal 1 for blockchain errors

### "Page not loading"
→ Check all 4 terminals are running

---

## Need Help?

1. Check **TROUBLESHOOTING** section in COMPLETE_GUIDE.md
2. Review browser console (F12) for errors
3. Check terminal outputs for error messages
4. Verify all prerequisites are installed
5. Try restarting from Step 1

---

## Next Steps

Once everything is working:

1. **Follow TESTING_GUIDE.md** for complete walkthrough
2. **Read ZKP_DESIGN.md** to understand Zero-Knowledge Proofs
3. **Explore PROJECT_SUMMARY.md** for architecture details
4. **Experiment** with different scenarios
5. **Customize** and add your own features!

---

## 🎉 You're All Set!

Your blockchain-based health identity system is ready to demo!

**Happy Building! 🚀**
