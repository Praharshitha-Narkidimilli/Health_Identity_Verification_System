import { useState, useEffect } from 'react';
import {
  connectWallet,
  initContract,
  getUserRole,
  isMetaMaskInstalled,
  formatAddress
} from './utils/blockchain';
import AdminDashboard from './components/AdminDashboard';
import HospitalDashboard from './components/HospitalDashboard';
import PatientDashboard from './components/PatientDashboard';
import VerifierDashboard from './components/VerifierDashboard';
import './App.css';

function App() {
  const [account, setAccount] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [contract, setContract] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        const contractData = await import('./config/contract.json');
        const contractABI = await import('./config/HealthCredentialSystem.json');
        
        window.contractAddress = contractData.address;
        window.contractABI = contractABI.abi;
      } catch (err) {
        setError('Contract not deployed. Please run: npm run deploy');
      }
    };
    
    init();
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        setAccount(null);
        setRole(null);
        setContract(null);
      } else {
        const newAccount = accounts[0];
        setAccount(newAccount);
        
        if (window.contractAddress && window.contractABI) {
          try {
            const { BrowserProvider, Contract } = await import('ethers');
            const provider = new BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();
            const contractInstance = new Contract(window.contractAddress, window.contractABI, signer);
            setContract(contractInstance);
            
            const userRole = await getUserRole(newAccount);
            setRole(userRole);
          } catch (err) {
            console.error('Error updating account:', err);
          }
        }
      }
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);

    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
    };
  }, []);

  const handleConnect = async () => {
    setLoading(true);
    setError(null);
    
    try {
      if (!isMetaMaskInstalled()) {
        throw new Error('Please install MetaMask extension');
      }

      const { address } = await connectWallet();
      setAccount(address);

      const contractInstance = await initContract(
        window.contractAddress,
        window.contractABI
      );
      setContract(contractInstance);

      const userRole = await getUserRole(address);
      setRole(userRole);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
                disabled={loading}
                className="connect-btn"
              >
                {loading ? 'Connecting...' : '🔗 Connect Wallet'}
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
                disabled={loading}
                className="connect-btn-large"
              >
                {loading ? 'Connecting...' : 'Connect MetaMask to Start'}
              </button>

              <div className="instructions">
                <h4>Setup Instructions:</h4>
                <ol>
                  <li>Install MetaMask extension</li>
                  <li>Add Hardhat Local network (Chain ID: 31337)</li>
                  <li>Import test account from Hardhat node</li>
                  <li>Click "Connect MetaMask to Start"</li>
                </ol>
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
