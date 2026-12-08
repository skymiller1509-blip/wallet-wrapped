// ------------------------------------------------------------------
// Trader personalities — 8 types, each with its own colour.
// Colours are CoinGecko brand accent colours, verified at
// https://brand.coingecko.com/visual-identity/color/
// The personality is OUR computation from CoinGecko trade data,
// not a CoinGecko field.
// ------------------------------------------------------------------

export const PERSONALITIES = {
  sniper: {
    id: 'sniper',
    name: 'The Sniper',
    color: '#2FB3FC', // Sky
    tagline: 'Patient. Precise. Gone before the crowd wakes up.',
  },
  diamond: {
    id: 'diamond',
    name: 'The Diamond Hand',
    color: '#4BCC00', // Gecko Green
    tagline: 'Buys once, holds forever, checks the price never.',
  },
  tourist: {
    id: 'tourist',
    name: 'The Tourist',
    color: '#FFE866', // Yellow
    tagline: 'Just passing through — and somehow still up.',
  },
  degen: {
    id: 'degen',
    name: 'The Degen',
    color: '#FF7761', // Tongue
    tagline: 'In the trenches every day. Sleep is for bear markets.',
  },
  collector: {
    id: 'collector',
    name: 'The Collector',
    color: '#7A55FF', // Purple
    tagline: 'One of everything, held like trading cards.',
  },
  stable: {
    id: 'stable',
    name: 'The Stable Genius',
    color: '#A6EF5F', // Bright Green
    tagline: 'Calm in the chaos. Stablecoins do the heavy lifting.',
  },
  nightowl: {
    id: 'nightowl',
    name: 'The Night Owl',
    color: '#F29FE3', // Pink
    tagline: 'Your best trades happen while everyone else sleeps.',
  },
  earlybird: {
    id: 'earlybird',
    name: 'The Early Bird',
    color: '#F7931A', // Lambo
    tagline: 'First one up, first one in. The morning is yours.',
  },
}

// Simple ordered rules on the wallet's 2026 data.
// stats: { tradeCount, winRate, avgHoldDays, nightShare, morningShare,
//          tokenCount, stableShare }
export function pickPersonality(stats) {
  const s = stats
  if (s.tradeCount <= 5) return { ...PERSONALITIES.tourist, reason: `Only ${s.tradeCount} trades all year. You dipped a toe in, looked around, and kept your cool.` }
  if (s.stableShare >= 0.5) return { ...PERSONALITIES.stable, reason: `${Math.round(s.stableShare * 100)}% of your wallet sat in stablecoins while the market did its thing. Steady wins.` }
  if (s.nightShare >= 0.5) return { ...PERSONALITIES.nightowl, reason: `${Math.round(s.nightShare * 100)}% of your trades happened between midnight and 6am. The night shift suits you.` }
  if (s.morningShare >= 0.5) return { ...PERSONALITIES.earlybird, reason: `${Math.round(s.morningShare * 100)}% of your trades happened before 10am. You catch the market before it wakes up.` }
  if (s.winRate >= 0.6 && s.avgHoldDays <= 3) return { ...PERSONALITIES.sniper, reason: `A ${Math.round(s.winRate * 100)}% win rate with an average hold of just ${s.avgHoldDays.toFixed(0)} days. Quick in, quick out, rarely wrong.` }
  if (s.avgHoldDays >= 60) return { ...PERSONALITIES.diamond, reason: `Your average hold is ${s.avgHoldDays.toFixed(0)} days. You buy, you hold, and the charts can do what they like.` }
  if (s.tokenCount >= 20 || s.tradeCount >= 50) return { ...PERSONALITIES.degen, reason: `${s.tradeCount} trades across ${s.tokenCount} tokens. You live in the trenches and you love it.` }
  if (s.tokenCount >= 10 && s.avgHoldDays >= 30) return { ...PERSONALITIES.collector, reason: `${s.tokenCount} different tokens, held for a month or more each. A collection, not a portfolio.` }
  if (s.winRate >= 0.5) return { ...PERSONALITIES.sniper, reason: `A ${Math.round(s.winRate * 100)}% win rate and a steady hand. You pick your shots.` }
  return { ...PERSONALITIES.diamond, reason: `Your average hold is ${s.avgHoldDays.toFixed(0)} days. You buy, you hold, and the charts can do what they like.` }
}
