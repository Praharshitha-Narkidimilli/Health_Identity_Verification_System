// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title HealthCredentialSystem
 * @notice Manages health credentials, hospital registrations, and trust scores
 * @dev All blockchain write operations must be called from frontend via MetaMask
 */
contract HealthCredentialSystem {
    
    // ============================================
    // STATE VARIABLES
    // ============================================
    
    address public admin; // Contract deployer (Admin role)
    uint256 public hospitalCount;
    uint256 public credentialCount;
    
    // ============================================
    // ENUMS
    // ============================================
    
    enum CredentialStatus { ACTIVE, REVOKED, EXPIRED }
    enum CredentialType { FITNESS, VACCINATION, DISCHARGE }
    
    // ============================================
    // STRUCTS
    // ============================================
    
    struct Hospital {
        uint256 id;
        address walletAddress;
        string name;
        uint256 trustScore; // 0-95
        bool isActive;
        uint256 totalIssued;
        uint256 totalRevoked;
        uint256 registeredAt;
    }
    
    struct Credential {
        uint256 id;
        address patientAddress;
        uint256 hospitalId;
        CredentialType credentialType;
        string ipfsHash; // Document stored on IPFS
        bytes32 dataHash; // Hash for ZKP verification
        uint256 issuedAt;
        uint256 expiresAt;
        CredentialStatus status;
        string claimValue; // e.g., "FIT_TO_FLY", "COVID_VACCINATED"
    }
    
    struct VerificationLog {
        uint256 credentialId;
        address verifierAddress;
        uint256 timestamp;
        string purpose;
        bool isValid;
    }
    
    // ============================================
    // MAPPINGS (Storage)
    // ============================================
    
    mapping(uint256 => Hospital) public hospitals; // hospitalId => Hospital
    mapping(address => uint256) public hospitalAddressToId; // address => hospitalId
    mapping(uint256 => Credential) public credentials; // credentialId => Credential
    mapping(address => uint256[]) public patientCredentials; // patient => credentialIds[]
    mapping(uint256 => VerificationLog[]) public credentialVerifications; // credentialId => logs[]
    
    // ============================================
    // EVENTS
    // ============================================
    
    event HospitalRegistered(uint256 indexed hospitalId, address indexed hospitalAddress, string name);
    event HospitalStatusChanged(uint256 indexed hospitalId, bool isActive);
    event CredentialIssued(uint256 indexed credentialId, address indexed patient, uint256 indexed hospitalId);
    event CredentialRevoked(uint256 indexed credentialId, uint256 hospitalId);
    event CredentialVerified(uint256 indexed credentialId, address indexed verifier, bool isValid);
    event TrustScoreUpdated(uint256 indexed hospitalId, uint256 newScore);
    
    // ============================================
    // MODIFIERS
    // ============================================
    
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }
    
    modifier onlyHospital() {
        require(hospitalAddressToId[msg.sender] != 0, "Only registered hospitals can perform this action");
        require(hospitals[hospitalAddressToId[msg.sender]].isActive, "Hospital is suspended");
        _;
    }
    
    modifier hospitalExists(uint256 _hospitalId) {
        require(_hospitalId > 0 && _hospitalId <= hospitalCount, "Hospital does not exist");
        _;
    }
    
    modifier credentialExists(uint256 _credentialId) {
        require(_credentialId > 0 && _credentialId <= credentialCount, "Credential does not exist");
        _;
    }
    
    // ============================================
    // CONSTRUCTOR
    // ============================================
    
    constructor() {
        admin = msg.sender; // Deployer becomes admin
    }
    
    // ============================================
    // ADMIN FUNCTIONS
    // ============================================
    
    /**
     * @notice Register a new hospital
     * @param _hospitalAddress Wallet address of the hospital
     * @param _name Hospital name
     */
    function registerHospital(address _hospitalAddress, string memory _name) 
        external 
        onlyAdmin 
    {
        require(_hospitalAddress != address(0), "Invalid hospital address");
        require(hospitalAddressToId[_hospitalAddress] == 0, "Hospital already registered");
        require(bytes(_name).length > 0, "Hospital name required");
        
        hospitalCount++;
        
        hospitals[hospitalCount] = Hospital({
            id: hospitalCount,
            walletAddress: _hospitalAddress,
            name: _name,
            trustScore: 80, // Initial trust score
            isActive: true,
            totalIssued: 0,
            totalRevoked: 0,
            registeredAt: block.timestamp
        });
        
        hospitalAddressToId[_hospitalAddress] = hospitalCount;
        
        emit HospitalRegistered(hospitalCount, _hospitalAddress, _name);
    }
    
    /**
     * @notice Suspend a hospital (prevent issuing credentials)
     */
    function suspendHospital(uint256 _hospitalId) 
        external 
        onlyAdmin 
        hospitalExists(_hospitalId) 
    {
        hospitals[_hospitalId].isActive = false;
        emit HospitalStatusChanged(_hospitalId, false);
    }
    
    /**
     * @notice Activate a suspended hospital
     */
    function activateHospital(uint256 _hospitalId) 
        external 
        onlyAdmin 
        hospitalExists(_hospitalId) 
    {
        hospitals[_hospitalId].isActive = true;
        emit HospitalStatusChanged(_hospitalId, true);
    }
    
    // ============================================
    // HOSPITAL FUNCTIONS
    // ============================================
    
    /**
     * @notice Issue a new health credential to a patient
     * @param _patientAddress Patient's wallet address
     * @param _credentialType Type of credential
     * @param _ipfsHash IPFS hash of the document
     * @param _dataHash Hash of credential data (for ZKP)
     * @param _expiresAt Expiration timestamp
     * @param _claimValue Specific claim (e.g., "FIT_TO_FLY")
     */
    function issueCredential(
        address _patientAddress,
        CredentialType _credentialType,
        string memory _ipfsHash,
        bytes32 _dataHash,
        uint256 _expiresAt,
        string memory _claimValue
    ) 
        external 
        onlyHospital 
        returns (uint256)
    {
        require(_patientAddress != address(0), "Invalid patient address");
        require(_expiresAt > block.timestamp, "Expiration must be in future");
        require(bytes(_ipfsHash).length > 0, "IPFS hash required");
        require(_dataHash != bytes32(0), "Data hash required");
        
        uint256 hospitalId = hospitalAddressToId[msg.sender];
        credentialCount++;
        
        credentials[credentialCount] = Credential({
            id: credentialCount,
            patientAddress: _patientAddress,
            hospitalId: hospitalId,
            credentialType: _credentialType,
            ipfsHash: _ipfsHash,
            dataHash: _dataHash,
            issuedAt: block.timestamp,
            expiresAt: _expiresAt,
            status: CredentialStatus.ACTIVE,
            claimValue: _claimValue
        });
        
        patientCredentials[_patientAddress].push(credentialCount);
        hospitals[hospitalId].totalIssued++;
        
        emit CredentialIssued(credentialCount, _patientAddress, hospitalId);
        
        return credentialCount;
    }
    
    /**
     * @notice Revoke a credential (only by issuing hospital)
     */
    function revokeCredential(uint256 _credentialId) 
        external 
        onlyHospital 
        credentialExists(_credentialId) 
    {
        uint256 hospitalId = hospitalAddressToId[msg.sender];
        Credential storage cred = credentials[_credentialId];
        
        require(cred.hospitalId == hospitalId, "Only issuing hospital can revoke");
        require(cred.status == CredentialStatus.ACTIVE, "Credential already revoked or expired");
        
        cred.status = CredentialStatus.REVOKED;
        hospitals[hospitalId].totalRevoked++;
        
        // Decrease trust score for revocation
        if (hospitals[hospitalId].trustScore >= 5) {
            hospitals[hospitalId].trustScore -= 5;
            emit TrustScoreUpdated(hospitalId, hospitals[hospitalId].trustScore);
        } else {
            hospitals[hospitalId].trustScore = 0;
            emit TrustScoreUpdated(hospitalId, hospitals[hospitalId].trustScore);
        }
        
        emit CredentialRevoked(_credentialId, hospitalId);
    }
    
    // ============================================
    // VERIFIER FUNCTIONS
    // ============================================
    
    /**
     * @notice Verify a credential and log the verification
     * @param _credentialId Credential to verify
     * @param _purpose Purpose of verification
     * @return isValid Whether credential is valid
     */
    function verifyCredential(uint256 _credentialId, string memory _purpose) 
        external 
        credentialExists(_credentialId) 
        returns (bool isValid)
    {
        Credential storage cred = credentials[_credentialId];
        
        if (block.timestamp > cred.expiresAt && cred.status == CredentialStatus.ACTIVE) {
            cred.status = CredentialStatus.EXPIRED;
        }
        
        isValid = cred.status == CredentialStatus.ACTIVE;
        
        Hospital storage hospital = hospitals[cred.hospitalId];
        if (isValid) {
            if (hospital.trustScore < 95) {
                hospital.trustScore += 1;
                emit TrustScoreUpdated(cred.hospitalId, hospital.trustScore);
            }
        } else {
            if (hospital.trustScore >= 2) {
                hospital.trustScore -= 2;
                emit TrustScoreUpdated(cred.hospitalId, hospital.trustScore);
            } else {
                hospital.trustScore = 0;
                emit TrustScoreUpdated(cred.hospitalId, hospital.trustScore);
            }
        }
        
        credentialVerifications[_credentialId].push(VerificationLog({
            credentialId: _credentialId,
            verifierAddress: msg.sender,
            timestamp: block.timestamp,
            purpose: _purpose,
            isValid: isValid
        }));
        
        emit CredentialVerified(_credentialId, msg.sender, isValid);
        
        return isValid;
    }
    
    /**
     * @notice Log ZK proof verification and update trust score
     * @param _credentialId Credential that was verified via ZKP
     * @param _purpose Purpose of verification
     * @param _isValid Whether the ZK proof was valid
     */
    function logZKVerification(uint256 _credentialId, string memory _purpose, bool _isValid)
        external
        credentialExists(_credentialId)
    {
        Credential storage cred = credentials[_credentialId];
        
        // Update trust score based on verification result
        Hospital storage hospital = hospitals[cred.hospitalId];
        if (_isValid) {
            if (hospital.trustScore < 95) {
                hospital.trustScore += 1;
                emit TrustScoreUpdated(cred.hospitalId, hospital.trustScore);
            }
        } else {
            if (hospital.trustScore >= 2) {
                hospital.trustScore -= 2;
                emit TrustScoreUpdated(cred.hospitalId, hospital.trustScore);
            } else {
                hospital.trustScore = 0;
                emit TrustScoreUpdated(cred.hospitalId, hospital.trustScore);
            }
        }
        
        credentialVerifications[_credentialId].push(VerificationLog({
            credentialId: _credentialId,
            verifierAddress: msg.sender,
            timestamp: block.timestamp,
            purpose: _purpose,
            isValid: _isValid
        }));
        
        emit CredentialVerified(_credentialId, msg.sender, _isValid);
    }
    
    /**
     * @notice Submit feedback for a hospital (affects trust score)
     * @param _hospitalId Hospital to rate
     * @param _isPositive Positive or negative feedback
     */
    function submitFeedback(uint256 _hospitalId, bool _isPositive) 
        external 
        hospitalExists(_hospitalId) 
    {
        Hospital storage hospital = hospitals[_hospitalId];
        
        if (_isPositive) {
            if (hospital.trustScore < 95) {
                hospital.trustScore += 2;
                if (hospital.trustScore > 95) {
                    hospital.trustScore = 95;
                }
            }
        } else {
            if (hospital.trustScore >= 3) {
                hospital.trustScore -= 3;
            } else {
                hospital.trustScore = 0;
            }
        }
        
        emit TrustScoreUpdated(_hospitalId, hospital.trustScore);
    }
    
    // ============================================
    // VIEW FUNCTIONS (No gas cost)
    // ============================================
    
    /**
     * @notice Get hospital information
     */
    function getHospitalInfo(uint256 _hospitalId) 
        external 
        view 
        hospitalExists(_hospitalId) 
        returns (Hospital memory) 
    {
        return hospitals[_hospitalId];
    }
    
    /**
     * @notice Get credential details
     */
    function getCredential(uint256 _credentialId) 
        external 
        view 
        credentialExists(_credentialId) 
        returns (Credential memory) 
    {
        return credentials[_credentialId];
    }
    
    /**
     * @notice Get all credentials for a patient
     */
    function getPatientCredentials(address _patientAddress) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return patientCredentials[_patientAddress];
    }
    
    /**
     * @notice Get verification logs for a credential
     */
    function getVerificationLogs(uint256 _credentialId) 
        external 
        view 
        credentialExists(_credentialId) 
        returns (VerificationLog[] memory) 
    {
        return credentialVerifications[_credentialId];
    }
    
    /**
     * @notice Check if address is admin
     */
    function isAdmin(address _address) external view returns (bool) {
        return _address == admin;
    }
    
    /**
     * @notice Check if address is a registered hospital
     */
    function isHospital(address _address) external view returns (bool) {
        return hospitalAddressToId[_address] != 0;
    }
    
    /**
     * @notice Get hospital ID from address
     */
    function getHospitalIdByAddress(address _address) external view returns (uint256) {
        return hospitalAddressToId[_address];
    }
    
    /**
     * @notice Get current trust score for a hospital
     */
    function getTrustScore(uint256 _hospitalId) 
        external 
        view 
        hospitalExists(_hospitalId) 
        returns (uint256) 
    {
        return hospitals[_hospitalId].trustScore;
    }
    
    /**
     * @notice Check if credential is currently valid
     */
    function isCredentialValid(uint256 _credentialId) 
        external 
        view 
        credentialExists(_credentialId) 
        returns (bool) 
    {
        Credential memory cred = credentials[_credentialId];
        return cred.status == CredentialStatus.ACTIVE && block.timestamp <= cred.expiresAt;
    }
}
