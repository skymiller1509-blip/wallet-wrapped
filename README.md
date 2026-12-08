# Wallet Wrapped 🎬

**Your year on Solana, told like a movie.**

Wallet Wrapped turns any Solana wallet's 2026 into a story you tap through, like Spotify Wrapped. It shows your real profit and loss, the coin you sold too early, your best hold, what would have happened if you'd just held, and your trader personality. At the end you get a summary card to share on X.

**Live app:** https://skymiller1509-blip.github.io/wallet-wrapped/
**Demo video (under 3 min):** https://www.youtube.com/watch?v=oz9DSgXOnQo

Data by CoinGecko API

---

## Screenshots

| Opening | Profit & loss | The one that got away | Share card |
|---|---|---|---|
| ![Opening](screenshots/opening.png) | ![PnL](screenshots/pnl.png) | ![Got away](screenshots/got-away.png) | ![Share card](screenshots/share-card.png) |

---

## The problem

Solana traders make hundreds of trades a year and rarely know how they did. Wallet explorers show raw transactions, not answers. Wallet Wrapped answers the questions traders actually ask: Did I make money? What was my best and worst call? Would I have done better if I'd just held?

**Who it's for:** everyday Solana traders, plus the crypto writers and creators who share their recaps.

---

## Features

- **Connect a wallet** (Phantom or Solflare) or tap **Try the demo wallet** to explore without connecting — or paste any Solana wallet address
- **Seven story cards:** Your number · The one that got away · Diamond hands · The ouch · If you'd just held · Your month · Your trader personality
- **Eight trader personalities**, each based on simple rules from the wallet's data
- **Share card:** download as an image or post to X in one tap
- [Stretch, if built] **Mint your Wrapped** as a free collectible on Solana devnet

---

## How CoinGecko API is used

Every number in the app starts from CoinGecko API data. The wallet endpoints below are Analyst plan or above (free for Long Tail builders until 31 Dec 2026 — claim it at https://tally.so/r/4arjxO). The free Demo plan does not include wallet endpoints, so without an Analyst key the app shows clearly-labelled demo data.

| Card | CoinGecko data used |
|---|---|
| Your number | `GET /onchain/wallets/{address}/pnl?networks=solana` — all-time realised + unrealised PnL. Note: this endpoint has no date filter, so the 2026 number is computed from the trades endpoint below, not from this one. |
| The one that got away | `GET /onchain/networks/solana/wallets/{address}/trades` (2026 trades) + current prices from `GET /onchain/simple/networks/solana/token_price/{addresses}` |
| Diamond hands / The ouch | `GET /onchain/wallets/{address}/balances?networks=solana` (current holdings) + trade history for buy prices |
| If you'd just held | 2026 trades + current balances, valued at January 2026 prices. The January holdings are reconstructed in your browser from the trades — CoinGecko has no historical wallet-balance endpoint. |
| Your month | `GET /onchain/networks/solana/wallets/{address}/trades` with `from`/`to` windows (max 30 days each, so 2026 takes 12 calls), grouped by month in the browser |
| Token names, logos | `GET /onchain/networks/{network}/tokens/{address}/info` and `GET /onchain/networks/{network}/tokens/multi/{addresses}` |

Base URL for paid keys: `https://pro-api.coingecko.com/api/v3` with the `x-cg-pro-api-key` header.

Responses are cached in memory and in localStorage for 1 hour to stay well within rate limits. "Data by CoinGecko API" appears on every screen that shows data, following the [attribution guide](https://brand.coingecko.com/resources/attribution-guide).

The monthly chart, the "if you'd just held" reconstruction and the eight trader personalities are computed in your browser from CoinGecko trade data. They are our own calculations, not CoinGecko fields.

The design uses CoinGecko's real brand colours, verified at https://brand.coingecko.com/visual-identity/color/: Gecko Green `#4BCC00`, Moon Night `#0D1217`, Moon Light `#FFFFFF`, Bright Green `#A6EF5F`, Forest Green `#19412D`, with accents Tongue `#FF7761`, Lambo `#F7931A`, Yellow `#FFE866`, Sky `#2FB3FC`, Purple `#7A55FF` and Pink `#F29FE3`. Headings are Bungee, body text is Nunito. This is not a reskin of the Builder Kit: the kit's Analytics recipe is a tokenized-stocks market dashboard, while Wallet Wrapped is a personal wallet story told in cards, built on the wallet endpoints the recipe never touches.

---

## How Solana is used

- **Wallet connect** with Solana wallet adapter (Phantom, Solflare). Your wallet is only ever read, never touched.
- **On-chain data:** the wallet's 2026 transactions, token holdings and prices are read through CoinGecko's on-chain wallet endpoints, which index Solana. We do not read transaction history from the public Solana RPC — it is rate-limited and wrong for a full year of history.
- [Stretch, if built] **Devnet mint:** the user signs a transaction to mint their summary card as a collectible on Solana devnet

---

## Run it yourself

**You need:** Node.js 18+ and a free CoinGecko API key (https://www.coingecko.com/en/api). For real wallet data you need the Analyst key — claim the free builder access at https://tally.so/r/4arjxO before 12 Dec 2026, 23:59 UTC.

```bash
git clone https://github.com/skymiller1509-blip/wallet-wrapped.git
cd wallet-wrapped
npm install
cp .env.example .env
# open .env and paste your CoinGecko API key
npm run dev
```

Open http://localhost:5173.

Without a key the app still runs and shows clearly-labelled demo data.

### .env.example

```
VITE_COINGECKO_API_KEY=your_key_here
SOLANA_RPC_URL=https://api.devnet.solana.com
```

Never commit your real `.env` file.

**Key visibility note:** this is a static site, so a `VITE_` variable is baked into the shipped JavaScript bundle at build time — anyone who opens devtools can see the key. That is normal for a demo app of this kind, and the key stays out of the repo. For production use, put the key behind your own tiny server proxy instead of shipping it in the bundle.

---

## Built during the hackathon

Everything in this repo was built between December 1 and December 15, 2026, for the Long Tail hackathon by CoinGecko API and Superteam.

## Team

Wrappies · @EmeraldPop15035

## License

MIT
