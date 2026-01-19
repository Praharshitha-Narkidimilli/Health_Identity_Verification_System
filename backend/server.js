const express = require('express');
const cors = require('cors');
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;

// ============================================
// MIDDLEWARE
// ============================================

app.use(cors());
app.use(express.json());

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'backend/uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF and images allowed.'));
    }
  }
});

// ============================================
// IPFS CLIENT (SIMULATED FOR DEMO)
// ============================================

// For production, use: const ipfs = create({ url: 'http://localhost:5001' });
// For demo, we'll simulate IPFS by generating fake hashes

const simulateIPFSUpload = async (filePath) => {
  // In production, this would upload to IPFS
  // For demo, we generate a fake IPFS hash
  const fileBuffer = fs.readFileSync(filePath);
  const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
  return `Qm${hash.substring(0, 44)}`; // Fake IPFS CID format
};

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Generate SHA-256 hash of file
 */
const generateSHA256Hash = (filePath) => {
  const fileBuffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(fileBuffer).digest('hex');
};

/**
 * Generate Poseidon hash for ZKP (simulated)
 */
const generatePoseidonHash = async (data) => {
  const hash = crypto.createHash('sha256').update(String(data)).digest('hex');
  return hash.substring(0, 16);
};

/**
 * Create credential data hash for blockchain
 */
const createCredentialDataHash = (credentialData) => {
  const dataString = JSON.stringify(credentialData);
  return '0x' + crypto.createHash('sha256').update(dataString).digest('hex');
};

// ============================================
// ROUTES
// ============================================

/**
 * Health check
 */
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Backend server is running',
    timestamp: new Date().toISOString()
  });
});

/**
 * Upload health document
 * POST /api/upload
 * Body: multipart/form-data with 'document' field
 * Returns: { fileHash, ipfsHash, fileName }
 */
app.post('/api/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    
    // Generate SHA-256 hash
    const fileHash = generateSHA256Hash(filePath);
    
    // Upload to IPFS (simulated)
    const ipfsHash = await simulateIPFSUpload(filePath);
    
    console.log(`📄 File uploaded: ${req.file.originalname}`);
    console.log(`🔐 SHA-256: ${fileHash}`);
    console.log(`📦 IPFS Hash: ${ipfsHash}`);
    
    res.json({
      success: true,
      fileHash,
      ipfsHash,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'File upload failed', details: error.message });
  }
});

/**
 * Generate credential data hash
 * POST /api/hash-credential
 * Body: { patientAddress, hospitalId, credentialType, claimValue, timestamp }
 * Returns: { dataHash }
 */
app.post('/api/hash-credential', async (req, res) => {
  try {
    const { patientAddress, hospitalId, credentialType, claimValue, timestamp } = req.body;
    
    if (!patientAddress || !hospitalId || !credentialType || !claimValue) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const credentialData = {
      patientAddress,
      hospitalId,
      credentialType,
      claimValue,
      timestamp: timestamp || Date.now()
    };

    const dataHash = createCredentialDataHash(credentialData);
    
    console.log(`🔑 Generated credential hash: ${dataHash}`);
    
    res.json({
      success: true,
      dataHash,
      credentialData
    });

  } catch (error) {
    console.error('Hash generation error:', error);
    res.status(500).json({ error: 'Hash generation failed', details: error.message });
  }
});

/**
 * Generate Poseidon hash for ZKP
 * POST /api/poseidon-hash
 * Body: { value }
 * Returns: { hash }
 */
app.post('/api/poseidon-hash', async (req, res) => {
  try {
    const { value } = req.body;
    
    if (!value) {
      return res.status(400).json({ error: 'Value required' });
    }

    const hash = await generatePoseidonHash(value);
    
    res.json({
      success: true,
      hash,
      input: value
    });

  } catch (error) {
    console.error('Poseidon hash error:', error);
    res.status(500).json({ error: 'Hash generation failed', details: error.message });
  }
});

/**
 * Retrieve file from IPFS (simulated)
 * GET /api/ipfs/:hash
 */
app.get('/api/ipfs/:hash', (req, res) => {
  const { hash } = req.params;
  
  // In production, this would fetch from IPFS
  // For demo, we return a placeholder
  res.json({
    success: true,
    message: 'IPFS retrieval simulated',
    hash,
    note: 'In production, this would return the actual file from IPFS'
  });
});

/**
 * Get upload statistics
 */
app.get('/api/stats', (req, res) => {
  const uploadsDir = path.join(__dirname, 'uploads');
  const files = fs.readdirSync(uploadsDir).filter(f => f !== '.gitkeep');
  
  res.json({
    totalUploads: files.length,
    files: files.map(f => ({
      name: f,
      size: fs.statSync(path.join(uploadsDir, f)).size
    }))
  });
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error', 
    details: err.message 
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('🏥 Health Identity Backend Server');
  console.log('='.repeat(60));
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📁 Upload directory: ${path.join(__dirname, 'uploads')}`);
  console.log(`🔐 IPFS: Simulated (for demo purposes)`);
  console.log('\n📡 Available endpoints:');
  console.log('  GET  /health');
  console.log('  POST /api/upload');
  console.log('  POST /api/hash-credential');
  console.log('  POST /api/poseidon-hash');
  console.log('  GET  /api/ipfs/:hash');
  console.log('  GET  /api/stats');
  console.log('\n' + '='.repeat(60) + '\n');
});

module.exports = app;
