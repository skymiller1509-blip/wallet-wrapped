// ------------------------------------------------------------------
// computeWrapped — turns raw trade/balance data into the 7 story cards.
// All of this is OUR computation, done in the browser from CoinGecko
// trade data. The monthly chart, the "if you'd just held" number and
// the trader personality are computed here, not CoinGecko fields.
// ------------------------------------------------------------------

import { pickPersonality } from './personality.js'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Grouping key for a trade or balance: the TOKEN ADDRESS, never the
// symbol. Dozens of different memecoins share a symbol (34 addresses
// all call themselves "SOL" in Blu's data, including scam impersonators
// like "Digital Trash"). Keying cost basis by symbol mixes those books
// together and explodes the numbers — that bug produced a -$1.87B fake
// PnL for Blu. Symbol is display-only. Fall back to symbol only when a
// record has no address (old mock data always has one).
function keyOf(t) {
  return t.token || t.symbol
}

// Known stablecoin mints (by address, not symbol — same impersonation
// problem). Used for the stableShare personality input.
const KNOWN_STABLES = new Set([
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
])

function monthIndex(dateStr) {
  return new Date(dateStr).getUTCMonth()
}

function hourUTC(dateStr) {
  return new Date(dateStr).getUTCHours()
}

/**
 * input: {
 *   trades: [{ token, symbol, name, kind: 'buy'|'sell', date, amount, priceUsd, volumeUsd }],
 *   balances: [{ token, symbol, name, amount, priceUsd, valueUsd }],
 *   currentPrices: { TOKEN_ADDRESS: priceUsd },
 *   pnlAllTime: { totalRealizedPnlUsd, totalUnrealizedPnlUsd } | null,
 * }
 * output: the data for all 7 story cards + the summary card.
 */
export function computeWrapped(input) {
  const trades = (input.trades || []).slice().sort((a, b) => new Date(a.date) - new Date(b.date))
  const balances = input.balances || []
  const prices = input.currentPrices || {}

  // --- average buy price per token (simple running average), keyed by
  // token address (see keyOf) ---
  const buyState = {} // tokenAddress -> { qty, spent }
  const realisedByMonth = new Array(12).fill(0)
  const realisedByTrade = [] // { trade, pnl }
  let wins = 0
  let sells = 0

  for (const t of trades) {
    const st = (buyState[keyOf(t)] = buyState[keyOf(t)] || { qty: 0, spent: 0 })
    if (t.kind === 'buy') {
      st.qty += t.amount
      st.spent += t.volumeUsd
    } else {
      // sell: cost basis = avg buy price * amount sold
      const avgBuy = st.qty > 0 ? st.spent / st.qty : t.priceUsd
      const cost = avgBuy * t.amount
      const pnl = t.volumeUsd - cost
      realisedByMonth[monthIndex(t.date)] += pnl
      realisedByTrade.push({ trade: t, pnl })
      sells += 1
      if (pnl > 0) wins += 1
      st.qty = Math.max(0, st.qty - t.amount)
      st.spent = Math.max(0, st.spent - cost)
    }
  }

  const totalPnl2026 = realisedByMonth.reduce((a, b) => a + b, 0)
  const winRate = sells > 0 ? wins / sells : 0

  // --- hold times (buy -> next sell of the same token) ---
  const holdDays = []
  const openBuys = {}
  for (const t of trades) {
    const q = (openBuys[keyOf(t)] = openBuys[keyOf(t)] || [])
    if (t.kind === 'buy') q.push(t)
    else if (q.length > 0) {
      const b = q.shift()
      holdDays.push((new Date(t.date) - new Date(b.date)) / 86400000)
    }
  }
  const avgHoldDays = holdDays.length > 0
    ? holdDays.reduce((a, b) => a + b, 0) / holdDays.length
    : 0

  // --- the one that got away: sold token, biggest missed gain ---
  let gotAway = null
  const soldQty = {}
  for (const t of trades) {
    if (t.kind !== 'sell') continue
    const s = (soldQty[keyOf(t)] = soldQty[keyOf(t)] || { qty: 0, proceeds: 0, symbol: t.symbol, name: t.name })
    s.qty += t.amount
    s.proceeds += t.volumeUsd
  }
  for (const [key, s] of Object.entries(soldQty)) {
    const now = (prices[key] || 0) * s.qty
    const missed = now - s.proceeds
    if (missed > 0 && (!gotAway || missed > gotAway.missedUsd)) {
      gotAway = { symbol: s.symbol, name: s.name, soldQty: s.qty, soldForUsd: s.proceeds, worthNowUsd: now, missedUsd: missed }
    }
  }

  // --- diamond hands: best multiple among tokens still held ---
  let diamond = null
  for (const b of balances) {
    const buys = trades.filter((t) => keyOf(t) === keyOf(b) && t.kind === 'buy')
    if (buys.length === 0) continue
    const avgBuy = buys.reduce((a, t) => a + t.volumeUsd, 0) / buys.reduce((a, t) => a + t.amount, 0)
    const multiple = avgBuy > 0 ? b.priceUsd / avgBuy : 1
    const firstBuy = buys[0].date
    const heldDays = Math.max(1, Math.round((Date.now() - new Date(firstBuy)) / 86400000))
    if (multiple > 1 && (!diamond || multiple > diamond.multiple)) {
      diamond = { symbol: b.symbol, name: b.name, multiple, valueUsd: b.valueUsd, heldDays, buyPriceUsd: avgBuy, nowPriceUsd: b.priceUsd }
    }
  }
  if (!diamond && balances.length > 0) {
    const b = balances[0]
    diamond = { symbol: b.symbol, name: b.name, multiple: 1, valueUsd: b.valueUsd, heldDays: 0, buyPriceUsd: b.priceUsd, nowPriceUsd: b.priceUsd }
  }

  // --- the ouch: worst single sell ---
  let ouch = null
  for (const r of realisedByTrade) {
    if (!ouch || r.pnl < ouch.pnl) ouch = r
  }

  // --- if you'd just held: rebuild Jan 1 holdings, value them today ---
  // Jan 1 qty per token = current qty + sold in 2026 - bought in 2026.
  const janQty = {}
  for (const b of balances) janQty[keyOf(b)] = (janQty[keyOf(b)] || 0) + b.amount
  for (const t of trades) {
    const y = new Date(t.date).getUTCFullYear()
    if (y !== 2026) continue
    if (t.kind === 'buy') janQty[keyOf(t)] = (janQty[keyOf(t)] || 0) - t.amount
    else janQty[keyOf(t)] = (janQty[keyOf(t)] || 0) + t.amount
  }
  // Jan 1 price per token: first 2026 trade price, else current price.
  const janPrice = {}
  for (const t of trades) {
    if (new Date(t.date).getUTCFullYear() !== 2026) continue
    if (janPrice[keyOf(t)] === undefined) janPrice[keyOf(t)] = t.priceUsd
  }
  let janValue = 0
  let heldNowValue = 0
  for (const [key, qty] of Object.entries(janQty)) {
    if (qty <= 0) continue
    const p0 = janPrice[key] || prices[key] || 0
    const p1 = prices[key] || p0
    janValue += qty * p0
    heldNowValue += qty * p1
  }
  const currentValue = balances.reduce((a, b) => a + b.valueUsd, 0)
  const held = {
    janValueUsd: janValue,
    heldNowUsd: heldNowValue,
    currentUsd: currentValue,
    diffUsd: currentValue - heldNowValue,
  }

  // --- months: best and worst month of 2026 ---
  const months = MONTHS.map((label, i) => ({ label, pnl: realisedByMonth[i] }))
  let bestMonth = months[0]
  let worstMonth = months[0]
  for (const m of months) {
    if (m.pnl > bestMonth.pnl) bestMonth = m
    if (m.pnl < worstMonth.pnl) worstMonth = m
  }

  // --- personality inputs ---
  const tokenCount = new Set(trades.map((t) => keyOf(t))).size
  const nightTrades = trades.filter((t) => { const h = hourUTC(t.date); return h >= 0 && h < 6 }).length
  const morningTrades = trades.filter((t) => { const h = hourUTC(t.date); return h >= 6 && h < 10 }).length
  const stableValue = balances
    .filter((b) => (b.token ? KNOWN_STABLES.has(b.token) : b.symbol === 'USDC' || b.symbol === 'USDT'))
    .reduce((a, b) => a + b.valueUsd, 0)
  const personalityStats = {
    tradeCount: trades.length,
    winRate,
    avgHoldDays,
    nightShare: trades.length > 0 ? nightTrades / trades.length : 0,
    morningShare: trades.length > 0 ? morningTrades / trades.length : 0,
    tokenCount,
    stableShare: currentValue > 0 ? stableValue / currentValue : 0,
  }
  const personality = pickPersonality(personalityStats)

  return {
    totalPnl2026,
    pnlAllTime: input.pnlAllTime || null,
    gotAway,
    diamond,
    ouch: ouch ? { symbol: ouch.trade.symbol, name: ouch.trade.name, pnl: ouch.pnl, soldForUsd: ouch.trade.volumeUsd, date: ouch.trade.date } : null,
    held,
    months,
    bestMonth,
    worstMonth,
    personality,
    personalityStats,
    currentValue,
    tradeCount: trades.length,
    tokenCount,
  }
}

export function fmtUsd(n, decimals = 0) {
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  return `${sign}$${abs.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`
}

export function fmtSignedUsd(n, decimals = 0) {
  const sign = n >= 0 ? '+' : '-'
  const abs = Math.abs(n)
  return `${sign}$${abs.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`
}
