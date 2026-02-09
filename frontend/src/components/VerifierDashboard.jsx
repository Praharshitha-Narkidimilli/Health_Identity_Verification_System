import { useState } from 'react';
import { formatAddress, formatDate } from '../utils/blockchain';
import { verifyZKProof } from '../utils/zkp';

function VerifierDashboard({ account, contract }) {
  const [credentialId, setCredentialId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [credentialDetails, setCredentialDetails] = useState(null);
  const [verificationResult, setVerificationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [zkProofInput, setZkProofInput] = useState('');
  const [zkVerificationResult, setZkVerificationResult] = useState(null);
  const [showZkVerification, setShowZkVerification] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setVerificationResult(null);
    setCredentialDetails(null);

    try {
      const cred = await contract.getCredential(credentialId);
      const hospital = await contract.hospitals(cred.hospitalId);

      const details = {
        id: Number(cred.id),
        patientAddress: cred.patientAddress,
        hospitalId: Number(cred.hospitalId),
        hospitalName: hospital.name,
        hospitalTrustScore: Number(hospital.trustScore),
        type: Number(cred.credentialType),
        claimValue: cred.claimValue,
        issuedAt: Number(cred.issuedAt),
        expiresAt: Number(cred.expiresAt),
        status: Number(cred.status),
        ipfsHash: cred.ipfsHash
      };

      setCredentialDetails(details);

      console.log('🔍 Verifying credential...');
      const tx = await contract.verifyCredential(credentialId, purpose);
      console.log('Transaction sent:', tx.hash);
      const receipt = await tx.wait();
      console.log('Transaction confirmed. Receipt:', receipt);
      console.log('All events:', receipt.logs);

      const event = receipt.logs.find(log => {
        try {
          const parsed = contract.interface.parseLog(log);
          console.log('Parsed event:', parsed.name, parsed.args);
          return parsed.name === 'CredentialVerified';
        } catch {
          return false;
        }
      });

      let isValid = false;
      if (event) {
        const parsed = contract.interface.parseLog(event);
        isValid = parsed.args.isValid;
        console.log('Verification result:', isValid);
      }

      setVerificationResult({
        isValid,
        timestamp: Date.now(),
        txHash: receipt.hash
      });

      setMessage({
        type: isValid ? 'success' : 'error',
        text: isValid ? '✅ Credential is VALID' : '❌ Credential is INVALID'
      });

    } catch (error) {
      console.error('Verification error:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (hospitalId, isPositive) => {
    setLoading(true);
    try {
      const tx = await contract.submitFeedback(hospitalId, isPositive);
      await tx.wait();
      setMessage({
        type: 'success',
        text: `Feedback submitted successfully! ${isPositive ? '👍' : '👎'}`
      });

      if (credentialDetails) {
        const hospital = await contract.hospitals(hospitalId);
        setCredentialDetails({
          ...credentialDetails,
          hospitalTrustScore: Number(hospital.trustScore)
        });
      }
    } catch (error) {
      console.error('Feedback error:', error);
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

  const getStatusClass = (status) => {
    const classes = ['status-active', 'status-revoked', 'status-expired'];
    return classes[status] || '';
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>🔍 Verifier Dashboard</h2>
        <p>Verify health credentials and submit feedback</p>
      </div>

      {message && (
        <div className={message.type === 'success' ? 'success-message' : 'error-banner'}>
          {message.text}
        </div>
      )}

      {/* ZK Proof Verification */}
      <div className="card" style={{ background: '#e7f3ff', border: '2px solid #2196F3' }}>
        <h3>🔐 Verify Zero-Knowledge Proof</h3>
        <p style={{ color: '#666', marginBottom: '1rem' }}>
          Verify a ZK proof without accessing sensitive medical information
        </p>
        
        <button
          className="btn"
          onClick={() => setShowZkVerification(!showZkVerification)}
          style={{ marginBottom: '1rem' }}
        >
          {showZkVerification ? 'Hide' : 'Show'} ZK Proof Verification
        </button>

        {showZkVerification && (
          <div>
            <div className="form-group">
              <label>Paste Proof JSON</label>
              <textarea
                rows="10"
                placeholder='{"proof": {...}, "publicSignals": [...]}'
                value={zkProofInput}
                onChange={(e) => setZkProofInput(e.target.value)}
                style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
              />
            </div>

            <button
              className="btn"
              onClick={async () => {
                setLoading(true);
                setMessage(null);
                try {
                  const proofData = JSON.parse(zkProofInput);
                  if (!proofData.proof || !proofData.publicSignals) {
                    throw new Error('Invalid proof format. Must have "proof" and "publicSignals" fields.');
                  }
                  const result = await verifyZKProof(proofData.proof, proofData.publicSignals);
                  setZkVerificationResult(result);
                  
                  // Log verification result to blockchain (both success and failure)
                  if (proofData.credentialId) {
                    try {
                      console.log(`📝 Logging ${result.isValid ? 'successful' : 'failed'} ZK verification...`);
                      const tx = await contract.logZKVerification(
                        proofData.credentialId, 
                        result.isValid ? 'ZK Proof Verification' : 'Failed ZK Proof Verification',
                        result.isValid
                      );
                      await tx.wait();
                      console.log(`✅ Verification logged, trust score ${result.isValid ? 'increased (+1)' : 'decreased (-2)'}`);
                    } catch (logError) {
                      console.error('Failed to log verification:', logError);
                    }
                  }
                  
                  setMessage({ 
                    type: result.isValid ? 'success' : 'error', 
                    text: result.isValid ? '✅ Proof verified successfully!' : `❌ ${result.error || 'Proof verification failed'}` 
                  });
                  
                  // Auto-fill credential ID if present (after render)
                  if (proofData.credentialId && result.isValid) {
                    setTimeout(() => {
                      const credIdInput = document.getElementById('zkLogCredId');
                      if (credIdInput) credIdInput.value = proofData.credentialId;
                    }, 100);
                  }
                } catch (error) {
                  console.error('ZKP verification error:', error);
                  setMessage({ type: 'error', text: error.message });
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading || !zkProofInput}
            >
              {loading ? 'Verifying...' : '🔍 Verify ZK Proof'}
            </button>

            {zkVerificationResult && (
              <div style={{ 
                marginTop: '1rem', 
                padding: '1.5rem', 
                background: zkVerificationResult.isValid ? '#d4edda' : '#f8d7da',
                border: `2px solid ${zkVerificationResult.isValid ? '#28a745' : '#dc3545'}`,
                borderRadius: '8px'
              }}>
                <h4 style={{ color: zkVerificationResult.isValid ? '#155724' : '#721c24' }}>
                  {zkVerificationResult.isValid ? '✅ PROOF VALID' : '❌ PROOF INVALID'}
                </h4>
                
                {zkVerificationResult.isValid && (
                  <div>
                    <p style={{ color: '#155724', marginTop: '1rem' }}>
                      <strong>Verified Claims:</strong>
                    </p>
                    <ul style={{ marginLeft: '1.5rem', color: '#155724' }}>
                      <li>✅ Credential exists on blockchain</li>
                      <li>✅ Credential is not revoked</li>
                      <li>✅ Credential is not expired</li>
                      <li>✅ Hospital trust score meets threshold ({zkVerificationResult.details.minTrustScore})</li>
                      <li>✅ Claim is valid</li>
                    </ul>

                    <div style={{ marginTop: '1rem', padding: '1rem', background: 'white', borderRadius: '8px' }}>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: '#333' }}>
                        <strong>🔒 Privacy Preserved:</strong> You verified the credential without learning:
                      </p>
                      <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
                        <li>Patient identity</li>
                        <li>Hospital name</li>
                        <li>Exact trust score</li>
                        <li>Medical details</li>
                        <li>Issuance/expiry dates</li>
                      </ul>
                    </div>

                    <div style={{ marginTop: '1rem' }}>
                      <label style={{ display: 'block', marginBottom: '0.5rem' }}>Log this verification on blockchain? (Optional)</label>
                      <input
                        type="text"
                        placeholder="Enter credential ID to log"
                        id="zkLogCredId"
                        style={{ marginBottom: '0.5rem' }}
                      />
                      <input
                        type="text"
                        placeholder="Purpose (e.g., Travel Clearance)"
                        id="zkLogPurpose"
                        style={{ marginBottom: '0.5rem' }}
                      />
                      <button
                        className="btn"
                        onClick={async () => {
                          const credId = document.getElementById('zkLogCredId').value;
                          const purpose = document.getElementById('zkLogPurpose').value;
                          if (!credId || !purpose) {
                            alert('Please enter credential ID and purpose');
                            return;
                          }
                          setLoading(true);
                          try {
                            const tx = await contract.logZKVerification(credId, purpose, true);
                            await tx.wait();
                            setMessage({ type: 'success', text: '✅ ZK verification logged on blockchain' });
                          } catch (error) {
                            console.error('Log error:', error);
                            setMessage({ type: 'error', text: error.message });
                          } finally {
                            setLoading(false);
                          }
                        }}
                        disabled={loading}
                      >
                        📝 Log Verification
                      </button>
                      <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.5rem' }}>
                        Note: Logging creates a blockchain record and updates hospital trust score (+1)
                      </p>
                    </div>
                  </div>
                )}

                <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#666' }}>
                  {zkVerificationResult.error || `Verified at: ${zkVerificationResult.details?.verifiedAt || 'N/A'}`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Regular Verification Form */}
      <div className="card">
        <h3>Verify Credential (Regular)</h3>
        <form onSubmit={handleVerify}>
          <div className="form-group">
            <label>Credential ID</label>
            <input
              type="number"
              min="1"
              placeholder="Enter credential ID"
              value={credentialId}
              onChange={(e) => setCredentialId(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Purpose of Verification</label>
            <input
              type="text"
              placeholder="e.g., Travel Clearance, Employment, Insurance"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Verifying...' : '🔍 Verify Credential'}
          </button>
        </form>
      </div>

      {/* Verification Result */}
      {verificationResult && credentialDetails && (
        <div className="card" style={{ 
          background: verificationResult.isValid ? '#d4edda' : '#f8d7da',
          border: `2px solid ${verificationResult.isValid ? '#28a745' : '#dc3545'}`
        }}>
          <h3 style={{ color: verificationResult.isValid ? '#155724' : '#721c24' }}>
            {verificationResult.isValid ? '✅ VERIFICATION SUCCESSFUL' : '❌ VERIFICATION FAILED'}
          </h3>

          <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', marginTop: '1rem' }}>
            <h4>Credential Details</h4>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <div>
                <p><strong>Credential ID:</strong> #{credentialDetails.id}</p>
                <p><strong>Type:</strong> {getCredentialTypeName(credentialDetails.type)}</p>
                <p><strong>Claim:</strong> {credentialDetails.claimValue}</p>
                <p><strong>Patient:</strong> {formatAddress(credentialDetails.patientAddress)}</p>
              </div>
              
              <div>
                <p><strong>Hospital:</strong> {credentialDetails.hospitalName}</p>
                <p>
                  <strong>Trust Score:</strong>{' '}
                  <span style={{ 
                    color: credentialDetails.hospitalTrustScore >= 70 ? '#28a745' : 
                           credentialDetails.hospitalTrustScore >= 50 ? '#ffc107' : '#dc3545',
                    fontWeight: 'bold'
                  }}>
                    {credentialDetails.hospitalTrustScore}/100
                  </span>
                </p>
                <p><strong>Issued:</strong> {formatDate(credentialDetails.issuedAt)}</p>
                <p><strong>Expires:</strong> {formatDate(credentialDetails.expiresAt)}</p>
              </div>
            </div>

            <div style={{ marginTop: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px' }}>
              <p>
                <strong>Status:</strong>{' '}
                <span className={`status-badge ${getStatusClass(credentialDetails.status)}`}>
                  {getStatusName(credentialDetails.status)}
                </span>
              </p>
              <p style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#666' }}>
                <strong>IPFS Hash:</strong> {credentialDetails.ipfsHash}
              </p>
            </div>

            <div style={{ marginTop: '1rem' }}>
              <h4>Validation Checks</h4>
              <div style={{ marginTop: '0.5rem' }}>
                <p style={{ color: credentialDetails.status === 0 ? '#28a745' : '#dc3545' }}>
                  {credentialDetails.status === 0 ? '✅' : '❌'} Status: {getStatusName(credentialDetails.status)}
                </p>
                <p style={{ color: Date.now() / 1000 <= credentialDetails.expiresAt ? '#28a745' : '#dc3545' }}>
                  {Date.now() / 1000 <= credentialDetails.expiresAt ? '✅' : '❌'} Not Expired
                </p>
                <p style={{ color: credentialDetails.hospitalTrustScore >= 50 ? '#28a745' : '#dc3545' }}>
                  {credentialDetails.hospitalTrustScore >= 50 ? '✅' : '❌'} Hospital Trust Score ≥ 50
                </p>
              </div>
            </div>
          </div>

          {verificationResult.isValid && (
            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', marginTop: '1rem' }}>
              <h4>Submit Feedback</h4>
              <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '1rem' }}>
                Your feedback helps maintain hospital trust scores
              </p>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button
                  className="btn"
                  onClick={() => handleSubmitFeedback(credentialDetails.hospitalId, true)}
                  disabled={loading}
                  style={{ flex: 1 }}
                >
                  👍 Positive Feedback
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => handleSubmitFeedback(credentialDetails.hospitalId, false)}
                  disabled={loading}
                  style={{ flex: 1 }}
                >
                  👎 Negative Feedback
                </button>
              </div>
            </div>
          )}

          <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: '#666' }}>
            <p><strong>Transaction Hash:</strong> {verificationResult.txHash}</p>
            <p><strong>Verified At:</strong> {new Date(verificationResult.timestamp).toLocaleString()}</p>
          </div>
        </div>
      )}

      {/* Comparison Cards */}
      <div className="grid">
        <div className="card" style={{ background: '#fff3cd', border: '2px solid #ffc107' }}>
          <h3>⚠️ Regular Verification</h3>
          <p style={{ fontSize: '0.9rem', color: '#333' }}>
            <strong>What it reveals:</strong>
          </p>
          <ul style={{ marginLeft: '1.5rem', fontSize: '0.85rem', color: '#856404' }}>
            <li>Patient identity</li>
            <li>Hospital name</li>
            <li>Exact trust score</li>
            <li>Issuance date</li>
            <li>Expiry date</li>
            <li>Full credential details</li>
          </ul>
        </div>

        <div className="card" style={{ background: '#d4edda', border: '2px solid #28a745' }}>
          <h3>🔐 ZK Proof Verification</h3>
          <p style={{ fontSize: '0.9rem', color: '#333' }}>
            <strong>What it reveals:</strong>
          </p>
          <ul style={{ marginLeft: '1.5rem', fontSize: '0.85rem', color: '#155724' }}>
            <li>✅ Credential is valid</li>
            <li>✅ Trust score ≥ threshold</li>
            <li>✅ Not expired</li>
            <li>✅ Not revoked</li>
            <li>❌ Nothing else!</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default VerifierDashboard;
