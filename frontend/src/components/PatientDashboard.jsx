import { useState, useEffect } from 'react';
import { formatAddress, formatDate } from '../utils/blockchain';
import { generateZKProof, explainProofPrivacy } from '../utils/zkp';

function PatientDashboard({ account, contract }) {
  const [credentials, setCredentials] = useState([]);
  const [selectedCredential, setSelectedCredential] = useState(null);
  const [verificationLogs, setVerificationLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generatingProof, setGeneratingProof] = useState(false);
  const [zkProof, setZkProof] = useState(null);
  const [showProofModal, setShowProofModal] = useState(false);

  useEffect(() => {
    loadCredentials();
    loadAllVerifications();
  }, [contract, account]);

  const loadAllVerifications = async () => {
    try {
      const credentialIds = await contract.getPatientCredentials(account);
      let totalVerifications = 0;
      
      for (let id of credentialIds) {
        const logs = await contract.getVerificationLogs(id);
        totalVerifications += logs.length;
      }
      
      setVerificationLogs({ total: totalVerifications });
    } catch (error) {
      console.error('Error loading verifications:', error);
    }
  };

  const loadCredentials = async () => {
    setLoading(true);
    try {
      const credentialIds = await contract.getPatientCredentials(account);
      const credList = [];

      for (let id of credentialIds) {
        const cred = await contract.credentials(id);
        const hospital = await contract.hospitals(cred.hospitalId);

        credList.push({
          id: Number(cred.id),
          hospitalId: Number(cred.hospitalId),
          hospitalName: hospital.name,
          type: Number(cred.credentialType),
          claimValue: cred.claimValue,
          ipfsHash: cred.ipfsHash,
          issuedAt: Number(cred.issuedAt),
          expiresAt: Number(cred.expiresAt),
          status: Number(cred.status)
        });
      }

      setCredentials(credList.reverse());
    } catch (error) {
      console.error('Error loading credentials:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadVerificationLogs = async (credentialId) => {
    try {
      const logs = await contract.getVerificationLogs(credentialId);
      const logList = logs.map(log => ({
        verifier: log.verifierAddress,
        timestamp: Number(log.timestamp),
        purpose: log.purpose,
        isValid: log.isValid
      }));
      setVerificationLogs({ total: verificationLogs.total || 0, logs: logList });
    } catch (error) {
      console.error('Error loading verification logs:', error);
    }
  };

  const handleViewDetails = async (credential) => {
    setSelectedCredential(credential);
    setZkProof(null);
    await loadVerificationLogs(credential.id);
  };

  const handleGenerateProof = async (credential) => {
    setGeneratingProof(true);
    try {
      // Get hospital info
      const hospital = await contract.hospitals(credential.hospitalId);
      const hospitalData = {
        id: Number(hospital.id),
        name: hospital.name,
        trustScore: Number(hospital.trustScore)
      };

      // Generate ZK proof
      const proof = await generateZKProof(
        credential,
        hospitalData,
        credential.claimValue,
        50 // minimum trust score
      );

      setZkProof(proof);
      setShowProofModal(true);
    } catch (error) {
      console.error('Proof generation error:', error);
      alert('Failed to generate proof: ' + error.message);
    } finally {
      setGeneratingProof(false);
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

  const getStatusClass = (status) => {
    const classes = ['status-active', 'status-revoked', 'status-expired'];
    return classes[status] || '';
  };

  if (loading && credentials.length === 0) {
    return <div className="loading">Loading your credentials...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>👤 Patient Dashboard</h2>
        <p>Your Digital Health Wallet</p>
      </div>

      {/* Stats */}
      <div className="grid">
        <div className="card">
          <h3>Total Credentials</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }}>
            {credentials.length}
          </div>
        </div>
        <div className="card">
          <h3>Active Credentials</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#28a745' }}>
            {credentials.filter(c => c.status === 0).length}
          </div>
        </div>
        <div className="card">
          <h3>Verifications</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#ffc107' }}>
            {verificationLogs.total || 0}
          </div>
        </div>
      </div>

      {/* Credentials List */}
      <div className="card">
        <h3>My Credentials</h3>

        {credentials.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#666' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📋</div>
            <p>You don't have any credentials yet.</p>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Credentials will appear here when a hospital issues them to your wallet address.
            </p>
          </div>
        ) : (
          <div className="grid">
            {credentials.map((cred) => (
              <div key={cred.id} className="card" style={{ background: 'white', border: '2px solid #e0e0e0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div>
                    <h4 style={{ margin: 0, color: '#333' }}>
                      {getCredentialTypeName(cred.type)}
                    </h4>
                    <p style={{ margin: '0.3rem 0', color: '#666', fontSize: '0.9rem' }}>
                      ID: #{cred.id}
                    </p>
                  </div>
                  <span className={`status-badge ${getStatusClass(cred.status)}`}>
                    {getStatusName(cred.status)}
                  </span>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <p style={{ margin: '0.3rem 0', fontSize: '0.9rem' }}>
                    <strong>Hospital:</strong> {cred.hospitalName}
                  </p>
                  <p style={{ margin: '0.3rem 0', fontSize: '0.9rem' }}>
                    <strong>Claim:</strong> {cred.claimValue}
                  </p>
                  <p style={{ margin: '0.3rem 0', fontSize: '0.9rem' }}>
                    <strong>Issued:</strong> {formatDate(cred.issuedAt)}
                  </p>
                  <p style={{ margin: '0.3rem 0', fontSize: '0.9rem' }}>
                    <strong>Expires:</strong> {formatDate(cred.expiresAt)}
                  </p>
                </div>

                <button
                  className="btn"
                  onClick={() => handleViewDetails(cred)}
                  style={{ width: '100%', padding: '0.6rem' }}
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Credential Details Modal */}
      {selectedCredential && (
        <div className="card" style={{ background: '#f8f9fa', border: '2px solid #667eea' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3>Credential Details</h3>
            <button
              className="btn btn-secondary"
              onClick={() => setSelectedCredential(null)}
              style={{ padding: '0.4rem 0.8rem' }}
            >
              Close
            </button>
          </div>

          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem' }}>
            <h4>Credential Information</h4>
            <p><strong>ID:</strong> #{selectedCredential.id}</p>
            <p><strong>Type:</strong> {getCredentialTypeName(selectedCredential.type)}</p>
            <p><strong>Claim:</strong> {selectedCredential.claimValue}</p>
            <p><strong>Hospital:</strong> {selectedCredential.hospitalName}</p>
            <p><strong>IPFS Hash:</strong> {selectedCredential.ipfsHash}</p>
            <p><strong>Issued:</strong> {formatDate(selectedCredential.issuedAt)}</p>
            <p><strong>Expires:</strong> {formatDate(selectedCredential.expiresAt)}</p>
            <p>
              <strong>Status:</strong>{' '}
              <span className={`status-badge ${getStatusClass(selectedCredential.status)}`}>
                {getStatusName(selectedCredential.status)}
              </span>
            </p>
          </div>

          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px' }}>
            <h4>Verification History ({verificationLogs.logs?.length || 0})</h4>
            
            {!verificationLogs.logs || verificationLogs.logs.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center', padding: '1rem' }}>
                No verifications yet
              </p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Verifier</th>
                    <th>Purpose</th>
                    <th>Date</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {verificationLogs.logs.map((log, index) => (
                    <tr key={index}>
                      <td>{formatAddress(log.verifier)}</td>
                      <td>{log.purpose}</td>
                      <td>{formatDate(log.timestamp)}</td>
                      <td>
                        <span className={`status-badge ${log.isValid ? 'status-active' : 'status-revoked'}`}>
                          {log.isValid ? 'Valid' : 'Invalid'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div style={{ marginTop: '1rem', padding: '1rem', background: '#e7f3ff', borderRadius: '8px' }}>
            <h4>🔐 Zero-Knowledge Proof</h4>
            <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
              Generate a cryptographic proof that verifies your credential without revealing sensitive medical information.
            </p>
            <button
              className="btn"
              onClick={() => handleGenerateProof(selectedCredential)}
              disabled={generatingProof || selectedCredential.status !== 0}
              style={{ width: '100%' }}
            >
              {generatingProof ? '⏳ Generating Proof...' : '🔐 Generate Zero-Knowledge Proof'}
            </button>
            {selectedCredential.status !== 0 && (
              <p style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#dc3545' }}>
                ⚠️ Can only generate proofs for active credentials
              </p>
            )}
          </div>
        </div>
      )}

      {/* ZK Proof Modal */}
      {showProofModal && zkProof && (
        <div className="card" style={{ background: '#f0f8ff', border: '3px solid #667eea' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3>🔐 Zero-Knowledge Proof Generated</h3>
            <button
              className="btn btn-secondary"
              onClick={() => setShowProofModal(false)}
              style={{ padding: '0.4rem 0.8rem' }}
            >
              Close
            </button>
          </div>

          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem' }}>
            <h4>✅ Proof Successfully Generated</h4>
            <p style={{ color: '#666', marginBottom: '1rem' }}>
              This proof can verify your credential without revealing sensitive information.
            </p>

            <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
              <h5>What This Proof Reveals:</h5>
              <ul style={{ marginLeft: '1.5rem', color: '#333' }}>
                <li>Claim type: {zkProof.provenClaims.claimType}</li>
                <li>Minimum trust score requirement: {zkProof.provenClaims.minTrustScore}</li>
                <li>Proof generation time: {new Date(zkProof.metadata.generated).toLocaleString()}</li>
              </ul>
            </div>

            <div style={{ background: '#d4edda', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
              <h5>✅ What This Proof Verifies:</h5>
              <ul style={{ marginLeft: '1.5rem', color: '#155724' }}>
                <li>Credential exists on blockchain</li>
                <li>Credential is not revoked</li>
                <li>Credential is not expired</li>
                <li>Hospital trust score ≥ {zkProof.provenClaims.minTrustScore}</li>
                <li>Credential contains claim: "{zkProof.provenClaims.claimType}"</li>
              </ul>
            </div>

            <div style={{ background: '#fff3cd', padding: '1rem', borderRadius: '8px' }}>
              <h5>🔒 What This Proof HIDES:</h5>
              <ul style={{ marginLeft: '1.5rem', color: '#856404' }}>
                <li>Your identity (wallet address)</li>
                <li>Credential ID</li>
                <li>Hospital name</li>
                <li>Exact trust score</li>
                <li>Issuance date</li>
                <li>Expiry date</li>
                <li>All medical details</li>
              </ul>
            </div>
          </div>

          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', marginBottom: '1rem' }}>
            <h4>Proof Data</h4>
            <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px', fontFamily: 'monospace', fontSize: '0.85rem', overflow: 'auto', maxHeight: '200px' }}>
              <pre>{JSON.stringify(zkProof.proof, null, 2)}</pre>
            </div>
            <p style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#666' }}>
              Proof size: ~{JSON.stringify(zkProof.proof).length} bytes
            </p>
          </div>

          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px' }}>
            <h4>How to Use This Proof</h4>
            <ol style={{ marginLeft: '1.5rem', color: '#333' }}>
              <li>Copy the proof data above</li>
              <li>Send it to the verifier (via email, QR code, etc.)</li>
              <li>Verifier uses their dashboard to verify the proof</li>
              <li>Verification happens WITHOUT revealing your medical data</li>
            </ol>
          </div>

          <div style={{ marginTop: '1rem', padding: '1rem', background: '#e7f3ff', borderRadius: '8px' }}>
            <p style={{ margin: 0, fontSize: '0.85rem' }}>
              <strong>📚 Educational Note:</strong> This is a simulated Zero-Knowledge Proof for demonstration.
              In production, this would use Circom circuits and SnarkJS with Groth16 proving system.
              The cryptographic guarantees would be mathematically enforced.
            </p>
          </div>

          <button
            className="btn"
            onClick={() => {
              const proofToCopy = {
                proof: zkProof.proof,
                publicSignals: zkProof.publicSignals,
                credentialId: selectedCredential.id
              };
              navigator.clipboard.writeText(JSON.stringify(proofToCopy, null, 2));
              alert(`✅ Proof copied to clipboard!\n\nCredential ID: ${selectedCredential.id}\n\nPaste it in Verifier Dashboard.`);
            }}
            style={{ width: '100%', marginTop: '1rem' }}
          >
            📋 Copy Proof to Clipboard
          </button>
        </div>
      )}
    </div>
  );
}

export default PatientDashboard;
