// ------------------------------------------------------------------
// Mock data — a realistic demo wallet, used whenever there is no
// CoinGecko API key (or the key cannot load wallet data).
// Everything here is sample data for the demo. It is labelled
// "Demo data" in the UI so nobody mistakes it for real numbers.
// ------------------------------------------------------------------

export const DEMO_ADDRESS = 'Demo wallet'

// One trade = one buy or sell of one token.
// priceUsd = the token price at trade time. volumeUsd = amount * priceUsd.
export const MOCK_TRADES = [
  { token: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', kind: 'buy', date: '2026-01-08T14:20:00Z', amount: 5.2, priceUsd: 96.4, volumeUsd: 501.28, txHash: 'demo-tx-001' },
  { token: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', kind: 'buy', date: '2026-02-11T09:05:00Z', amount: 4200000, priceUsd: 0.0000286, volumeUsd: 120.12, txHash: 'demo-tx-002' },
  { token: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', kind: 'sell', date: '2026-03-02T21:40:00Z', amount: 4200000, priceUsd: 0.0000429, volumeUsd: 180.18, txHash: 'demo-tx-003' },
  { token: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', kind: 'buy', date: '2026-03-14T02:15:00Z', amount: 640, priceUsd: 0.62, volumeUsd: 396.8, txHash: 'demo-tx-004' },
  { token: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', kind: 'sell', date: '2026-04-09T03:30:00Z', amount: 640, priceUsd: 0.81, volumeUsd: 518.4, txHash: 'demo-tx-005' },
  { token: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', symbol: 'WIF', name: 'dogwifhat', kind: 'buy', date: '2026-05-06T01:50:00Z', amount: 210, priceUsd: 1.43, volumeUsd: 300.3, txHash: 'demo-tx-006' },
  { token: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', symbol: 'WIF', name: 'dogwifhat', kind: 'sell', date: '2026-06-18T02:05:00Z', amount: 210, priceUsd: 0.45, volumeUsd: 94.5, txHash: 'demo-tx-007' },
  { token: '4k3Dyjzvzp8eMZWUXbBCjEvwSkfaV6j6vLxKxVj4Y7M', symbol: 'RAY', name: 'Raydium', kind: 'buy', date: '2026-06-25T23:10:00Z', amount: 180, priceUsd: 1.9, volumeUsd: 342.0, txHash: 'demo-tx-008' },
  { token: '4k3Dyjzvzp8eMZWUXbBCjEvwSkfaV6j6vLxKxVj4Y7M', symbol: 'RAY', name: 'Raydium', kind: 'sell', date: '2026-07-30T01:25:00Z', amount: 180, priceUsd: 2.55, volumeUsd: 459.0, txHash: 'demo-tx-009' },
  { token: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', kind: 'buy', date: '2026-08-12T02:40:00Z', amount: 2.4, priceUsd: 128.0, volumeUsd: 307.2, txHash: 'demo-tx-010' },
  { token: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', symbol: 'mSOL', name: 'Marinade Staked SOL', kind: 'buy', date: '2026-09-03T03:15:00Z', amount: 3.1, priceUsd: 142.5, volumeUsd: 441.75, txHash: 'demo-tx-011' },
  { token: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', kind: 'buy', date: '2026-10-05T22:50:00Z', amount: 2500000, priceUsd: 0.000051, volumeUsd: 127.5, txHash: 'demo-tx-012' },
  { token: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', kind: 'sell', date: '2026-10-28T01:05:00Z', amount: 2500000, priceUsd: 0.000073, volumeUsd: 182.5, txHash: 'demo-tx-013' },
  { token: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', kind: 'buy', date: '2026-11-11T02:20:00Z', amount: 420, priceUsd: 0.74, volumeUsd: 310.8, txHash: 'demo-tx-014' },
  { token: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin', kind: 'buy', date: '2026-12-01T10:00:00Z', amount: 500, priceUsd: 1.0, volumeUsd: 500.0, txHash: 'demo-tx-015' },
]

// Current holdings (what the wallet holds right now).
export const MOCK_BALANCES = [
  { token: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', amount: 7.6, priceUsd: 155.2, valueUsd: 1179.52 },
  { token: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin', amount: 500, priceUsd: 1.0, valueUsd: 500.0 },
  { token: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', symbol: 'mSOL', name: 'Marinade Staked SOL', amount: 3.1, priceUsd: 168.4, valueUsd: 522.04 },
  { token: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', amount: 420, priceUsd: 0.88, valueUsd: 369.6 },
]

// Current price of each token the wallet touched (for "what it is worth now").
export const MOCK_CURRENT_PRICES = {
  SOL: 155.2,
  BONK: 0.000345,
  JUP: 0.88,
  WIF: 0.62,
  RAY: 2.9,
  mSOL: 168.4,
  USDC: 1.0,
}

// All-time PnL summary, as the /pnl endpoint would return it.
export const MOCK_PNL = {
  totalRealizedPnlUsd: 4820.4,
  totalUnrealizedPnlUsd: 1150.75,
}

// Token logos (CoinGecko-hosted images, used for the story cards).
export const TOKEN_LOGOS = {
  SOL: 'https://assets.coingecko.com/coins/images/4128/standard/solana.png',
  BONK: 'https://assets.coingecko.com/coins/images/28600/standard/bonk.jpg',
  JUP: 'https://assets.coingecko.com/coins/images/29210/standard/jupiter-ag.png',
  WIF: 'https://assets.coingecko.com/coins/images/33566/standard/dogwifhat.jpg',
  RAY: 'https://assets.coingecko.com/coins/images/13928/standard/raydium.jpg',
  mSOL: 'https://assets.coingecko.com/coins/images/16047/standard/mSOL.png',
  USDC: 'https://assets.coingecko.com/coins/images/6319/standard/usdc.png',
}
