import { useState, useEffect } from 'react';
import { useDynamicContext } from '@dynamic-labs/sdk-react-core';
import {
  initContract,
  getUserRole,
  formatAddress
} from './utils/blockchain';
import AdminDashboard from './components/AdminDashboard';
import HospitalDashboard from './components/HospitalDashboard';
import PatientDashboard from './components/PatientDashboard';
import VerifierDashboard from './components/VerifierDashboard';
import './App.css';

function App() {
  const { primaryWallet, setShowAuthFlow, user, handleLogOut, authToken } = useDynamicContext();
  const [account, setAccount] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [contract, setContract] = useState(null);

  // Load contract config on mount
  useEffect(() => {
    const init = async () => {
      try {
        const contractData = await import('./config/contract.json');
        const contractABI = await import('./config/HealthCredentialSystem.json');
        
        window.contractAddress = contractData.address;
        window.contractABI = contractABI.abi;
        console.log('✅ Contract loaded');
      } catch (err) {
        setError('Contract not deployed. Please run: npm run deploy');
      }
    };
    
    init();
  }, []);

  // Setup wallet when connected
  useEffect(() => {
    const setupWallet = async () => {
      if (primaryWallet && window.contractAddress && window.contractABI) {
        try {
          setLoading(true);
          setError(null);
          
          const address = primaryWallet.address;
          console.log('✅ Wallet:', address);
          setAccount(address);

          const contractInstance = await initContract(
            window.contractAddress,
            window.contractABI,
            primaryWallet
          );
          setContract(contractInstance);

          const userRole = await getUserRole(address, contractInstance);
          console.log('✅ Role:', userRole);
          setRole(userRole);
        } catch (err) {
          console.error('Error:', err);
          setError(err.message);
        } finally {
          setLoading(false);
        }
      } else if (!primaryWallet) {
        setAccount(null);
        setRole(null);
        setContract(null);
      }
    };

    setupWallet();
  }, [primaryWallet, authToken]);

  // Listen for MetaMask account changes - force disconnect and reload
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      console.log('🔄 Account switched to:', accounts[0]);
      // Force disconnect from Dynamic
      if (handleLogOut) {
        try {
          await handleLogOut();
        } catch (e) {
          console.log('Logout error:', e);
        }
      }
      // Clear state
      setAccount(null);
      setRole(null);
      setContract(null);
      // Reload
      setTimeout(() => window.location.reload(), 100);
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    return () => window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
  }, [handleLogOut]);

  const handleConnect = () => {
    setShowAuthFlow(true);
  };

  const renderDashboard = () => {
    if (!account || !role) return null;

    const props = { account, contract };

    switch (role) {
      case 'ADMIN':
        return <AdminDashboard {...props} />;
      case 'HOSPITAL':
        return <HospitalDashboard {...props} />;
      case 'PATIENT':
        return <PatientDashboard {...props} />;
      case 'VERIFIER':
        return <VerifierDashboard {...props} />;
      default:
        return <VerifierDashboard {...props} />;
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1>🏥 Health Identity Blockchain</h1>
          <div className="header-right">
            {account ? (
              <div className="account-info">
                <span className="role-badge">{role}</span>
                <span className="address">{formatAddress(account)}</span>
              </div>
            ) : (
              <button 
                onClick={handleConnect}
                className="connect-btn"
              >
                🔗 Connect Wallet
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {error && (
          <div className="error-banner">
            ⚠️ {error}
          </div>
        )}

        {!account ? (
          <div className="welcome-screen">
            <div className="welcome-card">
              <h2>Welcome to Health Identity System</h2>
              <p>A blockchain-based platform for secure health credential management</p>
              
              <div className="features">
                <div className="feature">
                  <span className="icon">🔐</span>
                  <h3>Secure</h3>
                  <p>Blockchain-backed credentials</p>
                </div>
                <div className="feature">
                  <span className="icon">🕵️</span>
                  <h3>Private</h3>
                  <p>Zero-Knowledge Proofs</p>
                </div>
                <div className="feature">
                  <span className="icon">✅</span>
                  <h3>Verifiable</h3>
                  <p>Instant verification</p>
                </div>
              </div>

              <button 
                onClick={handleConnect}
                className="connect-btn-large"
              >
                Connect Wallet to Start
              </button>

              <div className="instructions">
                <h4>Supported Wallets:</h4>
                <ul>
                  <li>MetaMask</li>
                  <li>WalletConnect</li>
                  <li>Coinbase Wallet</li>
                  <li>Email/Social Login</li>
                </ul>
              </div>
            </div>
          </div>
        ) : (
          renderDashboard()
        )}
      </main>

      <footer className="footer">
        <p>Blockchain-Based Health Identity System | Demo Version</p>
      </footer>
    </div>
  );
}

export default App;
