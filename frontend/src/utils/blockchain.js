import { BrowserProvider, Contract } from 'ethers';

/**
 * Blockchain utility for interacting with MetaMask and smart contracts
 * Uses ethers.js v6 with BrowserProvider
 */

let provider = null;
let signer = null;
let contract = null;

const CHAIN_ID = 31337; // Hardhat local network
const BACKEND_URL = 'http://localhost:3001';

/**
 * Check if MetaMask is installed
 */
export const isMetaMaskInstalled = () => {
  return typeof window.ethereum !== 'undefined';
};

/**
 * Connect to MetaMask wallet
 * Returns: { address, chainId }
 */
export const connectWallet = async () => {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask is not installed. Please install MetaMask extension.');
  }

  try {
    // Request account access
    await window.ethereum.request({ method: 'eth_requestAccounts' });
    
    // Create provider (ethers v6)
    provider = new BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    
    console.log('🌐 Current Chain ID:', network.chainId);
    
    // Check if on correct network, if not, try to switch
    if (Number(network.chainId) !== CHAIN_ID) {
      console.log('⚠️ Wrong network detected. Attempting to switch to Hardhat Local...');
      
      try {
        // Try to switch to Hardhat network
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x7a69' }], // 31337 in hex
        });
        console.log('✅ Switched to Hardhat Local network');
      } catch (switchError) {
        // Network doesn't exist, add it
        if (switchError.code === 4902) {
          console.log('📝 Adding Hardhat Local network to MetaMask...');
          try {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: '0x7a69',
                chainName: 'Hardhat Local',
                rpcUrls: ['http://127.0.0.1:8545'],
                nativeCurrency: {
                  name: 'ETH',
                  symbol: 'ETH',
                  decimals: 18
                }
              }]
            });
            console.log('✅ Hardhat Local network added');
          } catch (addError) {
            throw new Error('Failed to add Hardhat Local network to MetaMask');
          }
        } else {
          throw new Error('Failed to switch to Hardhat Local network');
        }
      }
      
      // Recreate provider after network switch
      provider = new BrowserProvider(window.ethereum);
    }
    
    signer = await provider.getSigner();
    const address = await signer.getAddress();
    
    console.log('✅ Wallet connected:', address);
    console.log('✅ Chain ID:', CHAIN_ID);
    
    return {
      address,
      chainId: CHAIN_ID
    };
  } catch (error) {
    console.error('Wallet connection error:', error);
    throw error;
  }
};

/**
 * Initialize contract instance
 */
export const initContract = async (contractAddress, contractABI, dynamicWallet = null) => {
  let signerToUse;
  
  if (dynamicWallet) {
    try {
      // Force MetaMask to be on correct network BEFORE getting wallet client
      if (window.ethereum) {
        const currentChainId = await window.ethereum.request({ method: 'eth_chainId' });
        console.log('🌐 Current MetaMask chain:', currentChainId);
        
        if (currentChainId !== '0x7a69') {
          console.log('⚠️ Switching to Hardhat Local...');
          try {
            await window.ethereum.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: '0x7a69' }],
            });
            console.log('✅ Switched to Hardhat Local');
            // Wait for network switch to complete
            await new Promise(resolve => setTimeout(resolve, 1000));
          } catch (switchError) {
            if (switchError.code === 4902) {
              throw new Error('Hardhat Local network not found in MetaMask. Please add it manually.');
            }
            throw switchError;
          }
        }
      }
      
      // Now get fresh wallet client after network switch
      const walletClient = await dynamicWallet.getWalletClient();
      
      // Use window.ethereum directly instead of Dynamic's wallet client
      provider = new BrowserProvider(window.ethereum);
      
      // Check network
      const network = await provider.getNetwork();
      console.log('🌐 Provider network:', network.chainId);
      
      if (Number(network.chainId) !== CHAIN_ID) {
        throw new Error(`Please switch MetaMask to Hardhat Local network (Chain ID: ${CHAIN_ID})`);
      }
      
      signerToUse = await provider.getSigner();
      console.log('✅ Signer address:', await signerToUse.getAddress());
    } catch (error) {
      console.error('❌ Dynamic wallet error:', error);
      throw error;
    }
  } else {
    if (!signer) {
      throw new Error('Wallet not connected. Call connectWallet() first.');
    }
    signerToUse = signer;
  }
  
  contract = new Contract(contractAddress, contractABI, signerToUse);
  console.log('📜 Contract initialized at:', contractAddress);
  
  // Test contract connection
  try {
    const code = await provider.getCode(contractAddress);
    if (code === '0x') {
      console.error('❌ No contract at address:', contractAddress);
      throw new Error('Contract not deployed at this address. Run: npm run deploy');
    }
    console.log('✅ Contract exists at address');
  } catch (error) {
    console.error('❌ Contract check failed:', error);
    throw error;
  }
  
  return contract;
};

/**
 * Get current connected account
 */
export const getCurrentAccount = async () => {
  if (!provider) {
    return null;
  }
  
  const signer = await provider.getSigner();
  return await signer.getAddress();
};

/**
 * Get contract instance
 */
export const getContract = () => {
  if (!contract) {
    throw new Error('Contract not initialized. Call initContract() first.');
  }
  return contract;
};

/**
 * Listen for account changes
 */
export const onAccountChanged = (callback) => {
  if (window.ethereum) {
    window.ethereum.on('accountsChanged', callback);
  }
};

/**
 * Listen for chain changes
 */
export const onChainChanged = (callback) => {
  if (window.ethereum) {
    window.ethereum.on('chainChanged', (chainId) => {
      console.log('🔄 Chain changed:', chainId);
      callback(chainId);
      // Reload page on chain change (recommended by MetaMask)
      window.location.reload();
    });
  }
};

/**
 * Get user role from blockchain
 */
export const getUserRole = async (address, contractInstance = null) => {
  const contractToUse = contractInstance || contract;
  
  if (!contractToUse) {
    throw new Error('Contract not initialized');
  }
  
  try {
    console.log('=== ROLE CHECK START ===');
    console.log('🔍 Checking role for:', address);
    console.log('📜 Contract address:', contractToUse.target);
    
    // Check admin address from contract
    const adminAddress = await contractToUse.admin();
    console.log('👑 Admin address from contract:', adminAddress);
    console.log('🔍 Current address:', address);
    console.log('🔍 Addresses match?', adminAddress.toLowerCase() === address.toLowerCase());
    
    // Check if admin (highest priority)
    const isAdmin = await contractToUse.isAdmin(address);
    console.log('✅ isAdmin() returned:', isAdmin);
    if (isAdmin) {
      console.log('=== ROLE: ADMIN ===');
      return 'ADMIN';
    }
    
    // Check if hospital (second priority)
    const isHospital = await contractToUse.isHospital(address);
    console.log('✅ isHospital() returned:', isHospital);
    if (isHospital) {
      console.log('=== ROLE: HOSPITAL ===');
      return 'HOSPITAL';
    }
    
    // Check if has credentials (patient - third priority)
    const credentials = await contractToUse.getPatientCredentials(address);
    console.log('✅ Patient credentials:', credentials);
    console.log('✅ Credentials count:', credentials.length);
    if (credentials.length > 0) {
      console.log('=== ROLE: PATIENT ===');
      return 'PATIENT';
    }
    
    console.log('=== ROLE: VERIFIER (default) ===');
    return 'VERIFIER';
  } catch (error) {
    console.error('❌ Error getting user role:', error);
    return 'VERIFIER';
  }
};

/**
 * Upload file to backend
 */
export const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append('document', file);
  
  const response = await fetch(`${BACKEND_URL}/api/upload`, {
    method: 'POST',
    body: formData
  });
  
  if (!response.ok) {
    throw new Error('File upload failed');
  }
  
  return await response.json();
};

/**
 * Generate credential data hash
 */
export const generateCredentialHash = async (credentialData) => {
  const response = await fetch(`${BACKEND_URL}/api/hash-credential`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentialData)
  });
  
  if (!response.ok) {
    throw new Error('Hash generation failed');
  }
  
  return await response.json();
};

/**
 * Format address for display (0x1234...5678)
 */
export const formatAddress = (address) => {
  if (!address) return '';
  return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
};

/**
 * Format timestamp to readable date
 */
export const formatDate = (timestamp) => {
  return new Date(Number(timestamp) * 1000).toLocaleString();
};

/**
 * Get credential type name
 */
export const getCredentialTypeName = (type) => {
  const types = ['FITNESS', 'VACCINATION', 'DISCHARGE'];
  return types[type] || 'UNKNOWN';
};

/**
 * Get credential status name
 */
export const getCredentialStatusName = (status) => {
  const statuses = ['ACTIVE', 'REVOKED', 'EXPIRED'];
  return statuses[status] || 'UNKNOWN';
};

export default {
  isMetaMaskInstalled,
  connectWallet,
  initContract,
  getCurrentAccount,
  getContract,
  onAccountChanged,
  onChainChanged,
  getUserRole,
  uploadFile,
  generateCredentialHash,
  formatAddress,
  formatDate,
  getCredentialTypeName,
  getCredentialStatusName
};
