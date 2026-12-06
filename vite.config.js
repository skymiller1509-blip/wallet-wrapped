import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Buffer polyfill: @solana/web3.js expects Node's Buffer, which browsers
// do not have. We alias it to the `buffer` package and set it globally.
export default defineConfig({
  plugins: [react()],
  // GitHub Pages project site: assets must be relative to /wallet-wrapped/
  base: '/wallet-wrapped/',
  define: {
    global: 'globalThis',
  },
  resolve: {
    alias: {
      buffer: 'buffer',
    },
  },
  optimizeDeps: {
    include: ['buffer'],
  },
})
