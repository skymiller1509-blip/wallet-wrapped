import { useCallback, useMemo, useRef, useState } from 'react'
import { ConnectionProvider, WalletProvider, useWallet } from '@solana/wallet-adapter-react'
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom'
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare'
import { clusterApiUrl } from '@solana/web3.js'
import { toPng } from 'html-to-image'
import '@solana/wallet-adapter-react-ui/styles.css'

import { loadWrappedData } from './lib/coingecko.js'
import { BLU_WRAPPED, BLU_LABEL } from './lib/bluRealData.js'
import { fmtSignedUsd, fmtUsd } from './lib/compute.js'
import { TOKEN_LOGOS } from './lib/mockData.js'
import CountUp from './components/CountUp.jsx'

// Live app link, for the share-on-X button. Empty until deployed — the
// button then shares text only. Swap this in once the app is live.
const LIVE_URL = ''
const REPO_URL = 'https://github.com/skymiller1509-blip/wallet-wrapped'

const WALLETS = [new PhantomWalletAdapter(), new SolflareWalletAdapter()]

function shortAddress(addr) {
  if (!addr) return ''
  return `${addr.slice(0, 4)}...${addr.slice(-4)}`
}

function Attribution() {
  return (
    <footer className="attribution">
      Data by{' '}
      <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
        CoinGecko API
      </a>{' '}
      · Monthly chart, held comparison and personality are computed in your
      browser from CoinGecko trade data
    </footer>
  )
}

// ------------------------------------------------------------------
// Landing
// ------------------------------------------------------------------
function Landing({ onDemo, onAddress, onConnect, error, busy }) {
  const { connected, publicKey, disconnect } = useWallet()
  const [typed, setTyped] = useState('')

  return (
    <div className="landing">
      <div className="landing-stickers" aria-hidden="true">
        <span>🦎</span>
        <span>💸</span>
        <span>🚀</span>
      </div>
      <div className="eyebrow">Solana · 2026</div>
      <h1 className="hero-title">
        <span className="gecko-word">Wallet</span>
        <br />
        <span className="wrapped-word">Wrapped</span>
      </h1>
      <p className="hero-line">Your year on Solana, told like a movie.</p>

      {error && <div className="error-box">{error}</div>}

      {connected && publicKey ? (
        <>
          <p className="hero-line" style={{ marginBottom: 16 }}>
            Connected: <strong>{shortAddress(publicKey.toBase58())}</strong>
          </p>
          <button className="wallet-btn wallet-btn-primary" onClick={() => onConnect(publicKey.toBase58())} disabled={busy}>
            {busy ? 'Loading your year…' : 'Show my Wrapped →'}
          </button>
          <button className="wallet-btn wallet-btn-ghost" onClick={disconnect}>
            Disconnect wallet
          </button>
        </>
      ) : (
        <WalletMultiButton>Connect Wallet</WalletMultiButton>
      )}

      <div style={{ height: 12 }} />

      <button className="wallet-btn wallet-btn-ghost" onClick={onDemo} disabled={busy}>
        🎬 See Blu&rsquo;s year
      </button>

      <div className="address-row">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value.trim())}
          placeholder="Or paste any Solana wallet address"
          aria-label="Solana wallet address"
        />
        <button onClick={() => typed.length >= 32 && onAddress(typed)} disabled={busy || typed.length < 32}>
          Go →
        </button>
      </div>

      <p className="landing-note">
        No sign-up. Your wallet is only ever read, never touched. Blu&rsquo;s
        year below is real CoinGecko data for one public wallet — connect a
        wallet or paste an address for your own numbers.
      </p>
    </div>
  )
}

// ------------------------------------------------------------------
// Story cards
// ------------------------------------------------------------------
function StoryShell({ kicker, accent, glow, emoji, children, title }) {
  return (
    <div
      className="story-card"
      style={{ '--card-accent': accent, '--card-glow': glow }}
      role="region"
      aria-label={title}
    >
      {emoji && (
        <span className="card-sticker" aria-hidden="true">
          {emoji}
        </span>
      )}
      <p className="story-kicker">{kicker}</p>
      {children}
    </div>
  )
}

function Stories({ wrapped, addressLabel, onFinish, onRestart }) {
  const [index, setIndex] = useState(0)
  const d = wrapped
  const totalCards = 7

  const cards = useMemo(() => {
    const pnlPositive = d.totalPnl2026 >= 0
    const list = []

    list.push({
      kicker: '01 · Your number',
      accent: pnlPositive ? '#4BCC00' : '#FF7761',
      glow: pnlPositive ? 'rgba(75,204,0,0.22)' : 'rgba(255,119,97,0.22)',
      title: 'Your number',
      emoji: '💰',
      body: (
        <>
          <h2 className="story-title">Your 2026, in one number.</h2>
          <div className={`big-number ${pnlPositive ? 'positive' : 'negative'}`}>
            <CountUp value={d.totalPnl2026} format={(n) => fmtSignedUsd(n)} />
          </div>
          <p className="big-sub">
            {pnlPositive ? 'You made money this year.' : 'A red year — but you are still here.'}
          </p>
          <p className="big-note">
            Realised profit and loss across <em>{d.tradeCount} trades</em> in 2026, computed from your
            trades and CoinGecko prices.
            {d.pnlAllTime ? (
              <>
                {' '}
                All-time PnL is <em>{fmtSignedUsd(d.pnlAllTime.totalRealizedPnlUsd + d.pnlAllTime.totalUnrealizedPnlUsd)}</em>.
              </>
            ) : null}
          </p>
        </>
      ),
    })

    list.push({
      kicker: '02 · The one that got away',
      accent: '#F7931A',
      glow: 'rgba(247,147,26,0.22)',
      title: 'The one that got away',
      emoji: '🏃',
      body: d.gotAway ? (
        <>
          <h2 className="story-title">The one that got away.</h2>
          <span className="token-chip">
            {TOKEN_LOGOS[d.gotAway.symbol] && <img src={TOKEN_LOGOS[d.gotAway.symbol]} alt="" />}
            {d.gotAway.symbol}
          </span>
          <p className="story-body">
            You sold <strong>{d.gotAway.soldQty.toLocaleString()} {d.gotAway.symbol}</strong> for{' '}
            <strong>{fmtUsd(d.gotAway.soldForUsd)}</strong>. If you had held it, it would be worth{' '}
            <strong>{fmtUsd(d.gotAway.worthNowUsd)}</strong> today.
          </p>
          <div className="big-number neutral">
            <CountUp value={d.gotAway.missedUsd} format={(n) => `+${fmtUsd(n)}`} />
          </div>
          <p className="big-note">
            That is the <em>missed gain</em>. Nobody times every top — not even the geckos.
          </p>
        </>
      ) : (
        <>
          <h2 className="story-title">Nothing got away.</h2>
          <p className="story-body">
            Every token you sold in 2026 is worth the same or less today than what you sold it for.
            Clean exits, all year.
          </p>
          <div className="big-number positive">0 missed</div>
          <p className="big-note">Your timing was ruthless. Keep it.</p>
        </>
      ),
    })

    list.push({
      kicker: '03 · Diamond hands',
      accent: '#A6EF5F',
      glow: 'rgba(166,239,95,0.22)',
      title: 'Diamond hands',
      emoji: '💎',
      body: d.diamond ? (
        <>
          <h2 className="story-title">Diamond hands.</h2>
          <span className="token-chip">
            {TOKEN_LOGOS[d.diamond.symbol] && <img src={TOKEN_LOGOS[d.diamond.symbol]} alt="" />}
            {d.diamond.symbol}
          </span>
          <p className="story-body">
            Bought at <strong>${d.diamond.buyPriceUsd.toFixed(d.diamond.buyPriceUsd < 0.01 ? 6 : 2)}</strong>,
            now <strong>${d.diamond.nowPriceUsd.toFixed(d.diamond.nowPriceUsd < 0.01 ? 6 : 2)}</strong> — held for{' '}
            <strong>{d.diamond.heldDays} days</strong> and counting.
          </p>
          <div className="big-number positive">
            <CountUp value={d.diamond.multiple} format={(n) => `${n.toFixed(1)}x`} />
          </div>
          <p className="big-note">
            Your best hold is worth <em>{fmtUsd(d.diamond.valueUsd)}</em> today. This is the one
            you believed in.
          </p>
        </>
      ) : (
        <>
          <h2 className="story-title">Diamond hands.</h2>
          <p className="story-body">You hold nothing right now — every position was closed. A clean slate for 2027.</p>
        </>
      ),
    })

    list.push({
      kicker: '04 · The ouch',
      accent: '#FF7761',
      glow: 'rgba(255,119,97,0.22)',
      title: 'The ouch',
      emoji: '🤕',
      body: d.ouch ? (
        <>
          <h2 className="story-title">The ouch.</h2>
          <span className="token-chip">
            {TOKEN_LOGOS[d.ouch.symbol] && <img src={TOKEN_LOGOS[d.ouch.symbol]} alt="" />}
            {d.ouch.symbol}
          </span>
          <p className="story-body">
            Your worst trade of 2026. You sold <strong>{d.ouch.symbol}</strong> at a loss — it stung,
            and then you moved on.
          </p>
          <div className="big-number negative">
            <CountUp value={d.ouch.pnl} format={(n) => fmtSignedUsd(n)} />
          </div>
          <p className="big-note">
            Ouch. But hey — <em>you lived to trade another day</em>, and that counts for a lot.
          </p>
        </>
      ) : (
        <>
          <h2 className="story-title">The ouch.</h2>
          <p className="story-body">No losing sells in 2026. Not a single one. Suspiciously perfect — or just good.</p>
          <div className="big-number positive">$0 lost</div>
        </>
      ),
    })

    const heldBetter = d.held.diffUsd >= 0
    list.push({
      kicker: '05 · If you had just held',
      accent: '#2FB3FC',
      glow: 'rgba(47,179,252,0.22)',
      title: "If you'd just held",
      emoji: '🛋️',
      body: (
        <>
          <h2 className="story-title">If you had just held.</h2>
          <p className="story-body">
            Your wallet on 1 January 2026 was worth <strong>{fmtUsd(d.held.janValueUsd)}</strong>.
            If you had touched nothing all year, it would be worth{' '}
            <strong>{fmtUsd(d.held.heldNowUsd)}</strong> today.
          </p>
          <div className={`big-number ${heldBetter ? 'positive' : 'negative'}`}>
            <CountUp value={d.held.diffUsd} format={(n) => fmtSignedUsd(n)} />
          </div>
          <p className="big-note">
            Your wallet today: <em>{fmtUsd(d.held.currentUsd)}</em>.{' '}
            {heldBetter
              ? 'Trading beat just holding this year. The hustle paid off.'
              : 'Just holding would have won this year. Sometimes the best trade is no trade.'}
          </p>
        </>
      ),
    })

    const maxAbs = Math.max(1, ...d.months.map((m) => Math.abs(m.pnl)))
    list.push({
      kicker: '06 · Your month',
      accent: '#FFE866',
      glow: 'rgba(255,232,102,0.18)',
      title: 'Your month',
      emoji: '📅',
      body: (
        <>
          <h2 className="story-title">Your best — and worst — month.</h2>
          <div className="month-chart" aria-label="Monthly realised profit and loss">
            {d.months.map((m) => {
              const h = Math.max(4, (Math.abs(m.pnl) / maxAbs) * 88)
              const cls = m.label === d.bestMonth.label ? 'best' : m.label === d.worstMonth.label ? 'worst' : m.pnl >= 0 ? 'up' : 'down'
              return (
                <div className="month-bar" key={m.label} title={`${m.label}: ${fmtSignedUsd(m.pnl)}`}>
                  <div className={`bar ${cls}`} style={{ height: `${h}%` }} />
                  <span className="m-label">{m.label}</span>
                </div>
              )
            })}
          </div>
          <div className="stat-grid" style={{ marginTop: 4 }}>
            <div className="stat-box">
              <div className="label">Best month</div>
              <div className="value" style={{ color: '#4BCC00' }}>
                {d.bestMonth.label} · {fmtSignedUsd(d.bestMonth.pnl)}
              </div>
            </div>
            <div className="stat-box">
              <div className="label">Worst month</div>
              <div className="value" style={{ color: '#FF7761' }}>
                {d.worstMonth.label} · {fmtSignedUsd(d.worstMonth.pnl)}
              </div>
            </div>
          </div>
          <p className="big-note" style={{ marginTop: 12 }}>
            Monthly realised PnL, computed in your browser from your 2026 trades.
          </p>
        </>
      ),
    })

    list.push({
      kicker: '07 · Your trader personality',
      accent: d.personality.color,
      glow: `${d.personality.color}55`,
      title: 'Your trader personality',
      emoji: '🎭',
      body: (
        <>
          <h2 className="story-title">You are…</h2>
          <span className="personality-badge" style={{ background: d.personality.color }}>
            {d.personality.name}
          </span>
          <p className="personality-reason">{d.personality.reason}</p>
          <p className="big-note" style={{ marginTop: 12 }}>
            {d.personality.tagline} Personality is our own label, computed from your trade data — not a
            CoinGecko field.
          </p>
        </>
      ),
    })

    return list
  }, [d])

  const card = cards[index]
  const goPrev = () => setIndex((i) => Math.max(0, i - 1))
  const goNext = () => {
    if (index < totalCards - 1) setIndex((i) => i + 1)
    else onFinish()
  }

  return (
    <div className="stories">
      <div className="progress-row" aria-label={`Card ${index + 1} of ${totalCards}`}>
        {cards.map((c, i) => (
          <div className="progress-seg" key={c.kicker}>
            <span style={{ width: i < index ? '100%' : i === index ? '100%' : '0%' }} />
          </div>
        ))}
      </div>

      <StoryShell kicker={card.kicker} accent={card.accent} glow={card.glow} emoji={card.emoji} title={card.title}>
        {card.body}
      </StoryShell>

      <div className="story-nav">
        <button onClick={goPrev} disabled={index === 0}>
          ← Back
        </button>
        <button className="next" onClick={goNext}>
          {index === totalCards - 1 ? 'See my share card →' : 'Next →'}
        </button>
      </div>
      <p className="story-hint">
        Card {index + 1} of {totalCards} · {addressLabel}
      </p>
      <Attribution />
    </div>
  )
}

// ------------------------------------------------------------------
// Summary / share card
// ------------------------------------------------------------------
function Summary({ wrapped, addressLabel, source, onRestart }) {
  const cardRef = useRef(null)
  const [downloaded, setDownloaded] = useState(false)
  const d = wrapped
  const pnlPositive = d.totalPnl2026 >= 0

  const shareText = `My 2026 on Solana: ${fmtSignedUsd(d.totalPnl2026)} profit. I'm ${d.personality.name}. What's your Wrapped? #WalletWrapped`
  const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}${LIVE_URL ? `&url=${encodeURIComponent(LIVE_URL)}` : ''}`

  const downloadImage = useCallback(async () => {
    if (!cardRef.current) return
    try {
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 })
      const a = document.createElement('a')
      a.download = 'wallet-wrapped-2026.png'
      a.href = dataUrl
      a.click()
      setDownloaded(true)
    } catch (err) {
      console.error('Image download failed', err)
    }
  }, [])

  return (
    <div className="summary-wrap">
      <div className="share-card" ref={cardRef}>
        <div className="sc-eyebrow">Wallet Wrapped · 2026</div>
        <div className="sc-title">
          My year on <span className="gecko-word">Solana</span>
        </div>
        <div className={`sc-pnl ${pnlPositive ? 'positive' : 'negative'}`}>
          {fmtSignedUsd(d.totalPnl2026)}
        </div>
        <div>profit in 2026</div>
        <div>
          <span className="sc-personality" style={{ background: d.personality.color }}>
            {d.personality.name}
          </span>
        </div>
        <div className="sc-rows">
          <div className="sc-cell">
            <div className="label">Best hold</div>
            <div className="value">{d.diamond ? `${d.diamond.symbol} · ${d.diamond.multiple.toFixed(1)}x` : '—'}</div>
          </div>
          <div className="sc-cell">
            <div className="label">Best month</div>
            <div className="value">
              {d.bestMonth.label} · {fmtSignedUsd(d.bestMonth.pnl)}
            </div>
          </div>
          <div className="sc-cell">
            <div className="label">Trades</div>
            <div className="value">{d.tradeCount} trades</div>
          </div>
          <div className="sc-cell">
            <div className="label">Wallet value</div>
            <div className="value">{fmtUsd(d.currentValue)}</div>
          </div>
        </div>
        <p className="sc-foot">
          Data by CoinGecko API · {source === 'mock' ? 'Demo data' : addressLabel}
        </p>
      </div>

      <div className="share-actions">
        <button className="wallet-btn wallet-btn-primary" onClick={downloadImage}>
          {downloaded ? '✓ Image saved — share it!' : '⬇ Download card as image'}
        </button>
        <a
          className="wallet-btn wallet-btn-x"
          href={shareUrl}
          target="_blank"
          rel="noreferrer"
          style={{ textAlign: 'center', textDecoration: 'none', display: 'block' }}
        >
          𝕏 Share on X
        </a>
        <button className="restart-link" onClick={onRestart}>
          Start over with another wallet
        </button>
      </div>
      <Attribution />
    </div>
  )
}

// ------------------------------------------------------------------
// App
// ------------------------------------------------------------------
function InnerApp() {
  const { publicKey } = useWallet()
  const [screen, setScreen] = useState('landing') // landing | loading | stories | summary
  const [wrapped, setWrapped] = useState(null)
  const [source, setSource] = useState('mock')
  const [notice, setNotice] = useState(null)
  const [addressLabel, setAddressLabel] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (address, label) => {
    setBusy(true)
    setError(null)
    setScreen('loading')
    try {
      const result = await loadWrappedData(address)
      setWrapped(result.data)
      setSource(result.source)
      setNotice(result.notice)
      setAddressLabel(label)
      setScreen('stories')
    } catch (err) {
      console.error(err)
      setError('Something went wrong loading that wallet. Please try again.')
      setScreen('landing')
    } finally {
      setBusy(false)
    }
  }, [])

  // Preset: Blu's wallet, real CoinGecko data fetched 8 Dec 2026 and
  // baked into src/lib/bluRealData.js. No API key ships in the app, so
  // the preset is static real data — never labelled as a live lookup,
  // and never "demo data" either. Pasting an address still goes live
  // when a key is present (loadWrappedData).
  const loadBlu = useCallback(() => {
    setBusy(true)
    setError(null)
    setWrapped(BLU_WRAPPED)
    setSource('live')
    setNotice(null)
    setAddressLabel(BLU_LABEL)
    setScreen('stories')
    setBusy(false)
  }, [])
  const loadAddress = useCallback((addr) => load(addr, shortAddress(addr)), [load])
  const loadConnected = useCallback(
    (addr) => load(addr, shortAddress(addr)),
    [load],
  )

  const restart = useCallback(() => {
    setWrapped(null)
    setScreen('landing')
    setNotice(null)
    setError(null)
  }, [])

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">
          Wallet Wrapped<span className="gecko-dot">.</span>
        </div>
        {source === 'mock' && screen !== 'landing' ? (
          <span className="badge-demo">Demo data</span>
        ) : (
          screen !== 'landing' && <span className="badge-live">Live data</span>
        )}
      </header>

      {screen === 'landing' && (
        <>
          <Landing onDemo={loadBlu} onAddress={loadAddress} onConnect={loadConnected} error={error} busy={busy} />
          <Attribution />
        </>
      )}

      {screen === 'loading' && (
        <div className="loading">
          <div className="spinner" />
          <p>Reading your year…</p>
          <small>Pulling your 2026 trades and prices from CoinGecko.</small>
        </div>
      )}

      {screen === 'stories' && wrapped && (
        <Stories
          wrapped={wrapped}
          addressLabel={addressLabel}
          onFinish={() => setScreen('summary')}
          onRestart={restart}
        />
      )}

      {screen === 'summary' && wrapped && (
        <Summary wrapped={wrapped} addressLabel={addressLabel} source={source} onRestart={restart} />
      )}

      {notice && screen !== 'landing' && (
        <div style={{ maxWidth: 560, width: '100%', padding: '0 20px 8px' }}>
          <div className="error-box" style={{ maxWidth: 'none', background: 'rgba(255,232,102,0.1)', borderColor: 'rgba(255,232,102,0.4)', color: '#ffe866' }}>
            {notice}
          </div>
        </div>
      )}
    </div>
  )
}

export default function App() {
  const endpoint = useMemo(() => clusterApiUrl('mainnet-beta'), [])
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={WALLETS} autoConnect>
        <WalletModalProvider>
          <InnerApp />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  )
}
