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
    signer = await provider.getSigner();
    const address = await signer.getAddress();
    const network = await provider.getNetwork();
    
    console.log('✅ Wallet connected:', address);
    console.log('🌐 Chain ID:', network.chainId);
    
    // Check if on correct network
    if (Number(network.chainId) !== CHAIN_ID) {
      throw new Error(`Please switch to Hardhat Local network (Chain ID: ${CHAIN_ID})`);
    }
    
    return {
      address,
      chainId: Number(network.chainId)
    };
  } catch (error) {
    console.error('Wallet connection error:', error);
    throw error;
  }
};

/**
 * Initialize contract instance
 */
export const initContract = async (contractAddress, contractABI) => {
  if (!signer) {
    throw new Error('Wallet not connected. Call connectWallet() first.');
  }
  
  contract = new Contract(contractAddress, contractABI, signer);
  console.log('📜 Contract initialized:', contractAddress);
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
export const getUserRole = async (address) => {
  if (!contract) {
    throw new Error('Contract not initialized');
  }
  
  try {
    // Check if admin
    const isAdmin = await contract.isAdmin(address);
    if (isAdmin) {
      return 'ADMIN';
    }
    
    // Check if hospital
    const isHospital = await contract.isHospital(address);
    if (isHospital) {
      return 'HOSPITAL';
    }
    
    // Check if has credentials (patient)
    const credentials = await contract.getPatientCredentials(address);
    if (credentials.length > 0) {
      return 'PATIENT';
    }
    
    // Default to verifier
    return 'VERIFIER';
  } catch (error) {
    console.error('Error getting user role:', error);
    return 'UNKNOWN';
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
