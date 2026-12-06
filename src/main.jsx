import React from 'react'
import ReactDOM from 'react-dom/client'
import { Buffer } from 'buffer'
import App from './App.jsx'
import './index.css'

// @solana/web3.js expects Node's Buffer. Browsers do not have it, so we
// provide it from the `buffer` package (aliased in vite.config.js).
if (typeof window !== 'undefined' && !window.Buffer) {
  window.Buffer = Buffer
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
