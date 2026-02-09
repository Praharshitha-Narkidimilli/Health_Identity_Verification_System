import { useState, useEffect } from 'react';
import { uploadFile, generateCredentialHash, formatAddress, formatDate } from '../utils/blockchain';

function HospitalDashboard({ account, contract }) {
  const [hospitalInfo, setHospitalInfo] = useState(null);
  const [issuedCredentials, setIssuedCredentials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [formData, setFormData] = useState({
    patientAddress: '',
    credentialType: '0',
    claimValue: '',
    expiryDays: '365',
    document: null
  });

  useEffect(() => {
    loadHospitalInfo();
    loadIssuedCredentials();
    
    const interval = setInterval(() => {
      loadHospitalInfo();
    }, 3000);

    // Listen for TrustScoreUpdated events
    const handleTrustScoreUpdate = async (hospitalId, newScore, event) => {
      console.log('🔔 Trust score event:', hospitalId.toString(), newScore.toString());
      const myHospitalId = await contract.getHospitalIdByAddress(account);
      if (Number(hospitalId) === Number(myHospitalId)) {
        console.log('✅ My hospital score updated to:', newScore.toString());
        await loadHospitalInfo();
      }
    };
    
    contract.on('TrustScoreUpdated', handleTrustScoreUpdate);
    
    return () => {
      clearInterval(interval);
      contract.off('TrustScoreUpdated', handleTrustScoreUpdate);
    };
  }, [contract, account]);

  const loadHospitalInfo = async () => {
    try {
      const hospitalId = await contract.getHospitalIdByAddress(account);
      const info = await contract.hospitals(hospitalId);
      
      setHospitalInfo({
        id: Number(info.id),
        name: info.name,
        trustScore: Number(info.trustScore),
        totalIssued: Number(info.totalIssued),
        totalRevoked: Number(info.totalRevoked),
        isActive: info.isActive
      });
    } catch (error) {
      console.error('Error loading hospital info:', error);
    }
  };

  const loadIssuedCredentials = async () => {
    try {
      const hospitalId = await contract.getHospitalIdByAddress(account);
      const totalCredentials = await contract.credentialCount();
      const credentials = [];
      
      for (let i = 1; i <= Number(totalCredentials); i++) {
        const cred = await contract.credentials(i);
        if (Number(cred.hospitalId) === Number(hospitalId)) {
          credentials.push({
            id: Number(cred.id),
            patientAddress: cred.patientAddress,
            type: Number(cred.credentialType),
            claimValue: cred.claimValue,
            issuedAt: Number(cred.issuedAt),
            expiresAt: Number(cred.expiresAt),
            status: Number(cred.status)
          });
        }
      }
      
      setIssuedCredentials(credentials.reverse());
    } catch (error) {
      console.error('Error loading credentials:', error);
    }
  };

  const handleIssueCredential = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      // Step 1: Upload document
      if (!formData.document) {
        throw new Error('Please select a document');
      }

      console.log('📤 Uploading document...');
      const uploadResult = await uploadFile(formData.document);
      console.log('✅ Document uploaded:', uploadResult.ipfsHash);

      // Step 2: Generate credential hash
      const credentialData = {
        patientAddress: formData.patientAddress,
        hospitalId: hospitalInfo.id,
        credentialType: formData.credentialType,
        claimValue: formData.claimValue,
        timestamp: Date.now()
      };

      const hashResult = await generateCredentialHash(credentialData);
      console.log('🔐 Credential hash:', hashResult.dataHash);

      // Step 3: Calculate expiry
      const expiresAt = Math.floor(Date.now() / 1000) + (parseInt(formData.expiryDays) * 24 * 60 * 60);

      // Step 4: Issue credential on blockchain (MetaMask will popup)
      console.log('⏳ Issuing credential on blockchain...');
      const tx = await contract.issueCredential(
        formData.patientAddress,
        parseInt(formData.credentialType),
        uploadResult.ipfsHash,
        hashResult.dataHash,
        expiresAt,
        formData.claimValue
      );

      console.log('⏳ Transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Credential issued successfully');

      setMessage({ 
        type: 'success', 
        text: `Credential issued successfully! Transaction: ${tx.hash.substring(0, 10)}...` 
      });

      // Reset form
      setFormData({
        patientAddress: '',
        credentialType: '0',
        claimValue: '',
        expiryDays: '365',
        document: null
      });

      await loadHospitalInfo();
      await loadIssuedCredentials();

    } catch (error) {
      console.error('Issue credential error:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeCredential = async (credentialId) => {
    if (!window.confirm('Are you sure you want to revoke this credential?')) {
      return;
    }

    setLoading(true);
    try {
      const tx = await contract.revokeCredential(credentialId);
      await tx.wait();
      setMessage({ type: 'success', text: 'Credential revoked successfully' });
      await loadHospitalInfo();
      await loadIssuedCredentials();
    } catch (error) {
      console.error('Revoke error:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const getCredentialTypeName = (type) => {
    const types = ['FITNESS', 'VACCINATION', 'DISCHARGE'];
    return types[type] || 'UNKNOWN';
  };

  const getStatusName = (status) => {
    const statuses = ['ACTIVE', 'REVOKED', 'EXPIRED'];
    return statuses[status] || 'UNKNOWN';
  };

  if (!hospitalInfo) {
    return <div className="loading">Loading hospital information...</div>;
  }

  if (!hospitalInfo.isActive) {
    return (
      <div className="dashboard">
        <div className="error-banner">
          ⚠️ Your hospital account is suspended. Please contact the administrator.
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>🏥 Hospital Dashboard</h2>
        <p>{hospitalInfo.name}</p>
      </div>

      {message && (
        <div className={message.type === 'success' ? 'success-message' : 'error-banner'}>
          {message.text}
        </div>
      )}

      {/* Hospital Stats */}
      <div className="grid">
        <div className="card">
          <h3>Trust Score</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }}>
            {hospitalInfo.trustScore}/100
          </div>
        </div>
        <div className="card">
          <h3>Total Issued</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#28a745' }}>
            {hospitalInfo.totalIssued}
          </div>
        </div>
        <div className="card">
          <h3>Total Revoked</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#dc3545' }}>
            {hospitalInfo.totalRevoked}
          </div>
        </div>
      </div>

      {/* Issue Credential Form */}
      <div className="card">
        <h3>Issue New Credential</h3>
        <form onSubmit={handleIssueCredential}>
          <div className="form-group">
            <label>Patient Wallet Address</label>
            <input
              type="text"
              placeholder="0x..."
              value={formData.patientAddress}
              onChange={(e) => setFormData({ ...formData, patientAddress: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Credential Type</label>
            <select
              value={formData.credentialType}
              onChange={(e) => setFormData({ ...formData, credentialType: e.target.value })}
              required
            >
              <option value="0">FITNESS</option>
              <option value="1">VACCINATION</option>
              <option value="2">DISCHARGE</option>
            </select>
          </div>

          <div className="form-group">
            <label>Claim Value</label>
            <input
              type="text"
              placeholder="e.g., FIT_TO_FLY, COVID_VACCINATED"
              value={formData.claimValue}
              onChange={(e) => setFormData({ ...formData, claimValue: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Expiry (Days)</label>
            <input
              type="number"
              min="1"
              value={formData.expiryDays}
              onChange={(e) => setFormData({ ...formData, expiryDays: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Upload Document (PDF/Image)</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFormData({ ...formData, document: e.target.files[0] })}
              required
            />
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Issuing...' : '✅ Issue Credential'}
          </button>
        </form>
      </div>

      {/* Issued Credentials */}
      <div className="card">
        <h3>Issued Credentials ({issuedCredentials.length})</h3>
        
        {issuedCredentials.length === 0 ? (
          <p style={{ color: '#666', textAlign: 'center', padding: '2rem' }}>
            No credentials issued yet
          </p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Type</th>
                <th>Claim</th>
                <th>Issued</th>
                <th>Expires</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {issuedCredentials.map((cred) => (
                <tr key={cred.id}>
                  <td>#{cred.id}</td>
                  <td>{formatAddress(cred.patientAddress)}</td>
                  <td>{getCredentialTypeName(cred.type)}</td>
                  <td>{cred.claimValue}</td>
                  <td>{formatDate(cred.issuedAt)}</td>
                  <td>{formatDate(cred.expiresAt)}</td>
                  <td>
                    <span className={`status-badge status-${getStatusName(cred.status).toLowerCase()}`}>
                      {getStatusName(cred.status)}
                    </span>
                  </td>
                  <td>
                    {cred.status === 0 && (
                      <button
                        className="btn btn-danger"
                        onClick={() => handleRevokeCredential(cred.id)}
                        disabled={loading}
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default HospitalDashboard;
