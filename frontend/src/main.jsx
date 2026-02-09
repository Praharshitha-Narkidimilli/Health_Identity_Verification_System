import React from 'react'
import ReactDOM from 'react-dom/client'
import { DynamicContextProvider } from '@dynamic-labs/sdk-react-core'
import { EthereumWalletConnectors } from '@dynamic-labs/ethereum'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <DynamicContextProvider
      settings={{
        environmentId: import.meta.env.VITE_DYNAMIC_ENVIRONMENT_ID || 'REPLACE_WITH_YOUR_DYNAMIC_ENV_ID',
        walletConnectors: [EthereumWalletConnectors],
        eventsCallbacks: {
          onAuthSuccess: () => console.log('✅ Auth success'),
        },
        overrides: {
          evmNetworks: [
            {
              blockExplorerUrls: [''],
              chainId: 31337,
              chainName: 'Hardhat Local',
              iconUrls: [''],
              name: 'Hardhat Local',
              nativeCurrency: {
                decimals: 18,
                name: 'ETH',
                symbol: 'ETH',
              },
              networkId: 31337,
              rpcUrls: ['http://127.0.0.1:8545'],
              vanityName: 'Hardhat Local',
            },
          ],
        },
        initialAuthenticationMode: 'connect-only',
      }}
    >
      <App />
    </DynamicContextProvider>
  </React.StrictMode>,
)
