import { useState, useEffect } from 'react';
import { formatAddress } from '../utils/blockchain';

function AdminDashboard({ account, contract }) {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    address: '',
    name: ''
  });
  const [message, setMessage] = useState(null);

  useEffect(() => {
    loadHospitals();
    
    const interval = setInterval(() => {
      loadHospitals();
    }, 3000);
    
    return () => clearInterval(interval);
  }, [contract]);

  const loadHospitals = async () => {
    try {
      const count = await contract.hospitalCount();
      const hospitalList = [];
      
      for (let i = 1; i <= Number(count); i++) {
        const hospital = await contract.hospitals(i);
        hospitalList.push({
          id: Number(hospital.id),
          address: hospital.walletAddress,
          name: hospital.name,
          trustScore: Number(hospital.trustScore),
          isActive: hospital.isActive,
          totalIssued: Number(hospital.totalIssued),
          totalRevoked: Number(hospital.totalRevoked)
        });
      }
      
      setHospitals(hospitalList);
    } catch (error) {
      console.error('Error loading hospitals:', error);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const tx = await contract.registerHospital(formData.address, formData.name);
      console.log('⏳ Transaction sent:', tx.hash);
      
      await tx.wait();
      console.log('✅ Hospital registered');
      
      setMessage({ type: 'success', text: `Hospital "${formData.name}" registered successfully!` });
      setFormData({ address: '', name: '' });
      
      await loadHospitals();
    } catch (error) {
      console.error('Registration error:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = async (hospitalId) => {
    setLoading(true);
    try {
      const tx = await contract.suspendHospital(hospitalId);
      await tx.wait();
      setMessage({ type: 'success', text: 'Hospital suspended' });
      await loadHospitals();
    } catch (error) {
      console.error('Suspend error:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (hospitalId) => {
    setLoading(true);
    try {
      const tx = await contract.activateHospital(hospitalId);
      await tx.wait();
      setMessage({ type: 'success', text: 'Hospital activated' });
      await loadHospitals();
    } catch (error) {
      console.error('Activate error:', error);
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>👨‍💼 Admin Dashboard</h2>
        <p>Manage hospital registrations and system settings</p>
      </div>

      {message && (
        <div className={message.type === 'success' ? 'success-message' : 'error-banner'}>
          {message.text}
        </div>
      )}

      {/* Register Hospital Form */}
      <div className="card">
        <h3>Register New Hospital</h3>
        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label>Hospital Wallet Address</label>
            <input
              type="text"
              placeholder="0x..."
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              required
            />
          </div>
          
          <div className="form-group">
            <label>Hospital Name</label>
            <input
              type="text"
              placeholder="e.g., City General Hospital"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          
          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Registering...' : '✅ Register Hospital'}
          </button>
        </form>
      </div>

      {/* Registered Hospitals */}
      <div className="card">
        <h3>Registered Hospitals ({hospitals.length})</h3>
        
        {hospitals.length === 0 ? (
          <p style={{ color: '#666', textAlign: 'center', padding: '2rem' }}>
            No hospitals registered yet
          </p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Address</th>
                <th>Trust Score</th>
                <th>Issued</th>
                <th>Revoked</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {hospitals.map((hospital) => (
                <tr key={hospital.id}>
                  <td>#{hospital.id}</td>
                  <td>{hospital.name}</td>
                  <td>{formatAddress(hospital.address)}</td>
                  <td>
                    <span style={{ 
                      color: hospital.trustScore >= 70 ? '#28a745' : 
                             hospital.trustScore >= 50 ? '#ffc107' : '#dc3545',
                      fontWeight: 'bold'
                    }}>
                      {hospital.trustScore}/100
                    </span>
                  </td>
                  <td>{hospital.totalIssued}</td>
                  <td>{hospital.totalRevoked}</td>
                  <td>
                    <span className={`status-badge ${hospital.isActive ? 'status-active' : 'status-revoked'}`}>
                      {hospital.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td>
                    {hospital.isActive ? (
                      <button 
                        className="btn btn-danger" 
                        onClick={() => handleSuspend(hospital.id)}
                        disabled={loading}
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                      >
                        Suspend
                      </button>
                    ) : (
                      <button 
                        className="btn" 
                        onClick={() => handleActivate(hospital.id)}
                        disabled={loading}
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                      >
                        Activate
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

export default AdminDashboard;
