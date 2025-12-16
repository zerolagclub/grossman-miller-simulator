# Grossman-Miller Simulator

An interactive web app that brings the legendary 1988 market microstructure paper to life.

## Why it was made

Ever wondered how market makers actually provide liquidity? The Grossman-Miller model is foundational to understanding modern markets—from meme stocks to crypto—but the math can be intimidating. This simulator lets you *see* the economics play out visually.

## What it shows

- How prices move when buy/sell orders arrive asynchronously
- Why market makers earn a "liquidity premium" for bearing inventory risk
- The magic number: `n/(n+1)` — how many MMs determines how much immediacy you get
- Why adding more market makers compresses spreads
- Price autocorrelation from inventory unwinding (yes, it's negative!)

## How to play with it

```bash
npm install && npm run dev
```

Then:

1. Adjust parameters (# of market makers, trade size, volatility, risk aversion)
2. Hit "Run Simulation" and step through t=1 → t=2 → t=3
3. Watch prices, positions, and P&L evolve in real-time
4. Toggle "Show Formulas" to see the underlying math (KaTeX rendered)
5. Share scenarios via URL—params are encoded in the query string

## Tech Stack

Built with React 19 + Zustand + Recharts + Tailwind. Fully typed TypeScript. Frontend-only, runs entirely in browser.

## Who is this for?

Finance students, quant traders, DeFi devs building AMMs, or anyone curious about market microstructure.

## Learn More

**Lecture:** [The Grossman-Miller Market Making Model](https://open.substack.com/pub/crypt0grapher/p/lecture-6-the-grossman-miller-market?r=16wfjc&utm_campaign=post&utm_medium=web&showWelcomeOnShare=true)

**Original Paper:** Grossman, S.J. and Miller, M.H. (1988), "Liquidity and Market Structure," *The Journal of Finance*, Vol. 43, No. 3, pp. 617-633. [DOI](https://doi.org/10.1111/j.1540-6261.1988.tb04594.x)
