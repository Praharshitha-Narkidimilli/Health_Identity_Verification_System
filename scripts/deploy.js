const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Deploying HealthCredentialSystem...\n");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)), "ETH\n");

  // Deploy contract
  const HealthCredentialSystem = await hre.ethers.getContractFactory("HealthCredentialSystem");
  const contract = await HealthCredentialSystem.deploy();
  
  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  console.log("✅ HealthCredentialSystem deployed to:", contractAddress);
  console.log("👤 Admin address:", deployer.address);
  console.log("\n" + "=".repeat(60));

  // Save contract address and ABI for frontend
  const contractData = {
    address: contractAddress,
    chainId: 31337,
    deployer: deployer.address
  };

  // Create frontend config directory if it doesn't exist
  const frontendConfigDir = path.join(__dirname, "..", "frontend", "src", "config");
  if (!fs.existsSync(frontendConfigDir)) {
    fs.mkdirSync(frontendConfigDir, { recursive: true });
  }

  // Save contract address
  fs.writeFileSync(
    path.join(frontendConfigDir, "contract.json"),
    JSON.stringify(contractData, null, 2)
  );

  // Copy ABI
  const artifactPath = path.join(__dirname, "..", "artifacts", "contracts", "HealthCredentialSystem.sol", "HealthCredentialSystem.json");
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  
  fs.writeFileSync(
    path.join(frontendConfigDir, "HealthCredentialSystem.json"),
    JSON.stringify({ abi: artifact.abi }, null, 2)
  );

  console.log("\n📦 Contract data saved to frontend/src/config/");
  console.log("\n🎯 Next Steps:");
  console.log("1. Keep Hardhat node running");
  console.log("2. Import Account #0 into MetaMask (Admin)");
  console.log("3. Import Account #1 into MetaMask (Hospital)");
  console.log("4. Import Account #2 into MetaMask (Patient)");
  console.log("5. Start backend: npm run backend");
  console.log("6. Start frontend: npm run frontend");
  console.log("\n" + "=".repeat(60) + "\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
