// ------------------------------------------------------------------
// CoinGecko data layer.
// Wallet endpoints (Analyst plan only, base pro-api.coingecko.com):
//   GET /onchain/wallets/{address}/pnl?networks=solana
//       -> ALL-TIME PnL. No date params. The 2026 scope comes from
//          the trades endpoint below, not from this one.
//   GET /onchain/networks/solana/wallets/{address}/trades
//       -> trade history. from/to window max 30 days, so 2026 needs
//          12 monthly calls. Cursor pagination, up to 300 per page.
//   GET /onchain/wallets/{address}/balances?networks=solana
//       -> current holdings, top 50 by value, native SOL included.
//   GET /onchain/networks/solana/wallets/{address}/transfers
// Price/info endpoints work on all plans:
//   GET /onchain/simple/networks/solana/token_price/{addresses}
//   GET /onchain/networks/{network}/tokens/{address}/info
//   GET /onchain/networks/{network}/tokens/multi/{addresses}
//   GET /onchain/networks/{network}/pools/{pool}/ohlcv/{timeframe}
//
// No key -> realistic mock data, so the app always runs.
// Key present but wallet endpoints fail (e.g. Demo plan) -> mock data
// with a note, so the app never shows a dead screen.
// Responses are cached in memory + localStorage for 1 hour.
// ------------------------------------------------------------------

import { MOCK_TRADES, MOCK_BALANCES, MOCK_CURRENT_PRICES, MOCK_PNL } from './mockData.js'
import { computeWrapped } from './compute.js'

const API_KEY = import.meta.env.VITE_COINGECKO_API_KEY || ''
const HAS_KEY = API_KEY.length > 0
// The wallet endpoints only exist on paid plans (Analyst+), served from
// the Pro API host. A Demo key uses the public host and has no wallet
// endpoints, so it falls back to mock data for the wallet cards.
const BASE = 'https://pro-api.coingecko.com/api/v3'
const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hour
const memoryCache = new Map()

function cacheGet(key) {
  const hit = memoryCache.get(key)
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data
  try {
    const raw = localStorage.getItem(`ww-cache:${key}`)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Date.now() - parsed.at < CACHE_TTL_MS) {
        memoryCache.set(key, parsed)
        return parsed.data
      }
    }
  } catch {
    // localStorage unavailable (private mode etc.) — just skip the cache.
  }
  return null
}

function cacheSet(key, data) {
  const entry = { at: Date.now(), data }
  memoryCache.set(key, entry)
  try {
    localStorage.setItem(`ww-cache:${key}`, JSON.stringify(entry))
  } catch {
    // ignore quota errors — the in-memory cache still works.
  }
}

async function cgFetch(path) {
  const cached = cacheGet(path)
  if (cached) return cached
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'x-cg-pro-api-key': API_KEY, accept: 'application/json' },
  })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(`CoinGecko ${res.status} on ${path}: ${body.slice(0, 120)}`)
  }
  const data = await res.json()
  cacheSet(path, data)
  return data
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// --- Raw endpoint wrappers (return the API response as-is) ---

export async function getPnl(address) {
  return cgFetch(`/onchain/wallets/${address}/pnl?networks=solana`)
}

export async function getBalances(address) {
  return cgFetch(`/onchain/wallets/${address}/balances?networks=solana`)
}

export async function getTransfers(address) {
  return cgFetch(`/onchain/networks/solana/wallets/${address}/transfers`)
}

export async function getTokenPrice(addresses) {
  const list = addresses.join('%2C')
  return cgFetch(`/onchain/simple/networks/solana/token_price/${list}?include_24hr_price_change=true`)
}

export async function getTokenInfo(network, address) {
  return cgFetch(`/onchain/networks/${network}/tokens/${address}/info`)
}

export async function getPoolOhlcv(network, pool, timeframe) {
  return cgFetch(`/onchain/networks/${network}/pools/${pool}/ohlcv/${timeframe}`)
}

// One page of trades. `from`/`to` are unix seconds, max 30 days apart.
async function getTradesPage(address, from, to, cursor) {
  let path = `/onchain/networks/solana/wallets/${address}/trades?from=${from}&to=${to}&limit=300`
  if (cursor) path += `&cursor=${encodeURIComponent(cursor)}`
  return cgFetch(path)
}

// All 2026 trades: 12 monthly windows (the API allows at most 30 days
// per call). Each window is paged with the cursor until it is done.
export async function getTrades2026(address) {
  const all = []
  for (let m = 0; m < 12; m++) {
    const from = Math.floor(Date.UTC(2026, m, 1) / 1000)
    const to = Math.floor(Date.UTC(2026, m + 1, 1) / 1000) - 1
    let cursor = null
    let pages = 0
    do {
      const page = await getTradesPage(address, from, to, cursor)
      const items = page.data || []
      all.push(...items)
      cursor = page.cursor || page.next_cursor || null
      pages += 1
      if (pages > 20) break // safety valve: never loop forever
    } while (cursor)
    if (m < 11) await sleep(150) // be polite to the rate limit
  }
  return all
}

// --- Normalisation: API shapes -> the shape computeWrapped expects ---

function normaliseTrade(raw) {
  // Trades endpoint fields (per CoinGecko docs): kind buy/sell,
  // block_timestamp, from/to token address + amount, price_from_in_usd,
  // price_to_in_usd, volume_in_usd, tx_hash.
  const isSell = raw.kind === 'sell'
  const tokenAddress = isSell ? raw.from_token_address : raw.to_token_address
  const amount = Number(isSell ? raw.from_token_amount : raw.to_token_amount) || 0
  const priceUsd = Number(isSell ? raw.price_from_in_usd : raw.price_to_in_usd) || 0
  return {
    token: tokenAddress || '',
    symbol: (isSell ? raw.from_token_symbol : raw.to_token_symbol) || '?',
    name: (isSell ? raw.from_token_name : raw.to_token_name) || '',
    kind: isSell ? 'sell' : 'buy',
    date: new Date((raw.block_timestamp || 0) * 1000).toISOString(),
    amount,
    priceUsd,
    volumeUsd: Number(raw.volume_in_usd) || amount * priceUsd,
    txHash: raw.tx_hash || '',
  }
}

function normaliseBalance(raw) {
  return {
    token: raw.token_address || raw.address || '',
    symbol: raw.symbol || '?',
    name: raw.name || '',
    amount: Number(raw.balance ?? raw.amount) || 0,
    priceUsd: Number(raw.price_usd ?? raw.price) || 0,
    valueUsd: Number(raw.value_usd ?? raw.value) || 0,
  }
}

// --- Main entry point: load everything for one wallet ---

export function mockWrappedData() {
  return {
    source: 'mock',
    notice: 'Demo data — add your Analyst API key to load a real wallet.',
    data: computeWrapped({
      trades: MOCK_TRADES,
      balances: MOCK_BALANCES,
      currentPrices: MOCK_CURRENT_PRICES,
      pnlAllTime: MOCK_PNL,
    }),
  }
}

export async function loadWrappedData(address) {
  if (!HAS_KEY) return mockWrappedData()
  try {
    const [pnlRaw, tradesRaw, balancesRaw] = await Promise.all([
      getPnl(address),
      getTrades2026(address),
      getBalances(address),
    ])
    const trades = tradesRaw
      .map(normaliseTrade)
      .filter((t) => t.amount > 0 && new Date(t.date).getUTCFullYear() === 2026)
    const balances = (balancesRaw.data || balancesRaw || []).map(normaliseBalance).filter((b) => b.valueUsd > 0)
    const currentPrices = {}
    for (const b of balances) currentPrices[b.symbol] = b.priceUsd
    for (const t of trades) {
      if (currentPrices[t.symbol] === undefined) currentPrices[t.symbol] = t.priceUsd
    }
    return {
      source: 'live',
      notice: null,
      data: computeWrapped({
        trades,
        balances,
        currentPrices,
        pnlAllTime: pnlRaw?.data
          ? {
              totalRealizedPnlUsd: Number(pnlRaw.data.total_realized_pnl_usd) || 0,
              totalUnrealizedPnlUsd: Number(pnlRaw.data.total_unrealized_pnl_usd) || 0,
            }
          : null,
      }),
    }
  } catch (err) {
    console.warn('CoinGecko load failed, using demo data:', err)
    return {
      source: 'mock',
      notice: 'Could not load live wallet data (Demo keys do not include wallet endpoints — an Analyst key is needed). Showing demo data.',
      data: mockWrappedData().data,
    }
  }
}
