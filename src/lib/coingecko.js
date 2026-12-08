// ------------------------------------------------------------------
// CoinGecko data layer.
// Wallet endpoints (Analyst plan only, base pro-api.coingecko.com):
//   GET /onchain/wallets/{address}/pnl?networks=solana
//       -> ALL-TIME PnL. No date params. The 2026 scope comes from
//          the trades endpoint below, not from this one.
//   GET /onchain/networks/solana/wallets/{address}/trades
//       -> trade history. from/to window max 30 days, so 2026 needs
//          13 thirty-day windows. Cursor pagination (meta.next_cursor),
//          up to 100 per page. Trades carry token addresses only —
//          symbols come from GET /tokens/multi (see below).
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

export async function getTokensMulti(network, addresses) {
  // Batch token info: GET /onchain/networks/{network}/tokens/multi/{a,b,c}
  // Returns JSON:API data with attributes { address, name, symbol, ... }.
  // The trades endpoint never returns symbols, only addresses, so this is
  // how every trade gets a real symbol and name (bug 6 fix).
  const list = addresses.join(',')
  return cgFetch(`/onchain/networks/${network}/tokens/multi/${list}`)
}

// Resolve symbols/names for a list of token addresses. Returns a Map
// address -> { symbol, name }. Defensive about the response shape.
export async function resolveTokenSymbols(addresses) {
  const unique = [...new Set(addresses.filter(Boolean))]
  const map = new Map()
  const CHUNK = 30
  for (let i = 0; i < unique.length; i += CHUNK) {
    const chunk = unique.slice(i, i + CHUNK)
    try {
      const res = await getTokensMulti('solana', chunk)
      const items = Array.isArray(res?.data) ? res.data : []
      for (const item of items) {
        const a = item.attributes || item
        const addr = a.address || item.id || ''
        if (!addr) continue
        map.set(addr, { symbol: a.symbol || '?', name: a.name || '' })
      }
    } catch (err) {
      console.warn('Token symbol lookup failed for a batch:', err)
    }
    if (i + CHUNK < unique.length) await sleep(150)
  }
  return map
}

// One page of trades. `from`/`to` are unix seconds, max 30 days apart.
async function getTradesPage(address, from, to, cursor) {
  let path = `/onchain/networks/solana/wallets/${address}/trades?from=${from}&to=${to}&limit=100`
  if (cursor) path += `&cursor=${encodeURIComponent(cursor)}`
  return cgFetch(path)
}

// 2026 as 13 windows of at most 30 days: the trades endpoint rejects any
// window over 30 days with HTTP 400, so calendar months (31 days) can
// never work (bug 1 fix). Month attribution comes from each trade's own
// date, so chunk boundaries do not affect the monthly chart.
export function windows2026() {
  const windows = []
  let cur = Date.UTC(2026, 0, 1) / 1000
  const end = Date.UTC(2027, 0, 1) / 1000
  while (cur < end) {
    const next = Math.min(cur + 30 * 86400, end)
    windows.push({ from: cur, to: next - 1 })
    cur = next
  }
  return windows
}

// All 2026 trades: 13 thirty-day windows (the API allows at most 30 days
// per call). Each window is paged with the cursor until it is done.
export async function getTrades2026(address) {
  const all = []
  for (const { from, to } of windows2026()) {
    let cursor = null
    let pages = 0
    do {
      const page = await getTradesPage(address, from, to, cursor)
      const items = page.data || []
      all.push(...items)
      // The cursor lives at page.meta.next_cursor (bug 2 fix).
      cursor = (page.meta || {}).next_cursor || null
      pages += 1
      if (pages > 100) break // safety valve: never loop forever
    } while (cursor)
    await sleep(150) // be polite to the rate limit
  }
  return all
}

// --- Normalisation: API shapes -> the shape computeWrapped expects ---

function normaliseTrade(raw) {
  // The trades endpoint returns JSON:API objects: the real fields live
  // under `attributes`, and block_timestamp is an ISO string, not unix
  // seconds (bug 3 fix). Trades carry token ADDRESSES only — no symbol
  // or name — so symbol/name start as '' and are filled in later by
  // resolveTokenSymbols (bug 6 fix).
  const a = raw.attributes || raw
  const isSell = a.kind === 'sell'
  const tokenAddress = isSell ? a.from_token_address : a.to_token_address
  const amount = Number(isSell ? a.from_token_amount : a.to_token_amount) || 0
  const priceUsd = Number(isSell ? a.price_from_in_usd : a.price_to_in_usd) || 0
  const ts = a.block_timestamp
  const date = typeof ts === 'string' ? new Date(ts).toISOString() : new Date((ts || 0) * 1000).toISOString()
  return {
    token: tokenAddress || '',
    symbol: '',
    name: '',
    kind: isSell ? 'sell' : 'buy',
    date,
    amount,
    priceUsd,
    volumeUsd: Number(a.volume_in_usd) || amount * priceUsd,
    txHash: a.tx_hash || '',
  }
}

function normaliseBalance(raw) {
  // Balance entries may be nested under attributes too.
  const b = raw.attributes || raw
  let token = b.token_address || b.address || ''
  // The balances endpoint represents native SOL with the system program
  // address; trades use the wrapped SOL mint. Map it so holdings match
  // their trades (e.g. diamond hands) by token address.
  if (token === '11111111111111111111111111111111' && (b.symbol || '') === 'SOL') {
    token = 'So11111111111111111111111111111111111111112'
  }
  return {
    token,
    symbol: b.symbol || '?',
    name: b.name || '',
    amount: Number(b.balance ?? b.amount) || 0,
    priceUsd: Number(b.price_usd ?? b.price) || 0,
    valueUsd: Number(b.value_usd ?? b.value) || 0,
  }
}

// Unpack the balances response: `data` is a single object whose
// attributes hold the totals and the top-50 list (bug 4 fix).
function unpackBalances(balancesRaw) {
  const data = balancesRaw?.data
  if (!data) return { balances: [], totalValueUsd: 0, totalHoldings: 0 }
  if (Array.isArray(data)) {
    return { balances: data.map(normaliseBalance), totalValueUsd: 0, totalHoldings: data.length }
  }
  const attrs = data.attributes || data
  return {
    balances: (attrs.balances || []).map(normaliseBalance).filter((b) => b.valueUsd > 0),
    totalValueUsd: Number(attrs.total_value_usd) || 0,
    totalHoldings: Number(attrs.total_holdings) || 0,
  }
}

// Unpack the PnL response: totals live under data.attributes (bug 5 fix).
function unpackPnl(pnlRaw) {
  const attrs = pnlRaw?.data?.attributes || pnlRaw?.data || null
  if (!attrs) return null
  return {
    totalRealizedPnlUsd: Number(attrs.total_realized_pnl_usd) || 0,
    totalUnrealizedPnlUsd: Number(attrs.total_unrealized_pnl_usd) || 0,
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
    // Trades carry addresses only — resolve symbols/names in batches.
    const symbolMap = await resolveTokenSymbols(trades.map((t) => t.token))
    for (const t of trades) {
      const hit = symbolMap.get(t.token)
      t.symbol = hit?.symbol || '?'
      t.name = hit?.name || ''
    }
    const { balances } = unpackBalances(balancesRaw)
    // Prices keyed by TOKEN ADDRESS (compute keys cost basis by address —
    // symbols collide across impersonator tokens).
    const currentPrices = {}
    for (const b of balances) currentPrices[b.token || b.symbol] = b.priceUsd
    for (const t of trades) {
      const k = t.token || t.symbol
      if (currentPrices[k] === undefined) currentPrices[k] = t.priceUsd
    }
    return {
      source: 'live',
      notice: null,
      data: computeWrapped({
        trades,
        balances,
        currentPrices,
        pnlAllTime: unpackPnl(pnlRaw),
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
