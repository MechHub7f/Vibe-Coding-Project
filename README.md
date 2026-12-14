# NH Fuel & Markets

A New Hampshire dashboard for fuel prices, weather, markets, and news. Designed
for a university final exam in Computing Fundamentals.

Everything runs from committed fixtures — no API keys, no internet, no setup.
Open https://tales-encourage-verse-sci.trycloudflare.com/ (if on hotspot) or  http://localhost:3000 after starting, and it works.

## What it shows

- **Gasoline & Diesel** — New England (PADD 1A) weekly retail prices with a
  fill-up signal, signal breakdown (momentum, volatility, confidence),
  interactive fill-up & commute calculator, 8-week price history table, and
  timeframe-selectable price chart.
- **Weather** — current conditions with a weather emoji, full-sentence
  multi-day forecast descriptions, 7-day outlook, statewide temperature range,
  and a search box that geocodes any New Hampshire town (falls back to 12
  curated towns when offline). Weather alerts sidebar when active.
- **Stocks** — 20 large companies and ETFs with price, daily change, sparkline,
  and sector filter. Clearly labelled **sample data** — no provider license needed.
- **News** — tabbed headlines (NH / USA / Global) with real links to
  NHPR, NYT, and BBC; fetched from RSS feeds with committed fixture fallback.
- **Themes** — five colour themes (Light, Midnight, Navy, Forest, Sepia)
  applied instantly via a cookie — no reload, no server storage, zero flash.
- **Dashboard** — weather hero with today/tomorrow preview, statewide range,
  breaking news column, markets as stock squircles, and fuel cards with
  inline sparklines. Two-column responsive layout.

Predictions are short-horizon heuristics (recent average + trend), not
guarantees. See `lib/predict.ts`.

## Quick start

```bash
git clone <repo-url>
cd Vibe-Coding-Project
npm install
npm run build
npm start
```

Open http://localhost:3000. No keys, no internet, nothing else.

```bash
npm test        # 106 tests, 4 Vitest suites
npm run dev     # development server with hot reload
```

## Data modes

- **Fixture mode (default)** — serves committed data from `fixtures/`. Works
  completely offline. Weather fixtures are real Open-Meteo captures (12 towns,
  captured 2026-12-13); fuel fixtures are real EIA readings; stock fixtures
  are synthetic sample data; news fixtures have real NHPR/NYT/BBC headlines.
- **Live mode** (`USE_LIVE_DATA=1`) — fetches fuel from EIA (needs a free
  `EIA_API_KEY`) and weather from Open-Meteo (no key). Stocks and news remain
  fixture-backed. Every source falls back to its fixture on failure.

The town search box always fetches Open-Meteo live (keyless) for towns
outside the curated 12, and falls back to Concord with a visible note.

## Stock fixtures

The committed `fixtures/stocks.json` is a **20-symbol synthetic baseline**,
regenerable offline with `python3 scripts/gen_stock_fixture.py` (seeded random
walks — it never reads a provider capture).

A real Twelve Data capture can be written locally with
`scripts/fetch_stocks.py` (gitignored). Twelve Data's free Basic plan is for
internal use only — never serve a capture on a public demo.

## Documentation

- `documentation.md` — human-friendly overview and usage.
- `documentationai.md` — exhaustive technical reference for AI agents.
- `docs/data-sources.md` — provider details and free/paid options.
- `docs/legal-notes.md` — attribution, disclaimers, and licensing.
- `agents/` — three reviewer-agent definitions with their findings.

## Scripts

```bash
npm run dev        # development server (hot reload)
npm run build      # production build
npm start          # production server on :3000
npm run typecheck  # TypeScript only
npm test           # 106 Vitest tests
npm run test:watch # watch mode
```

## Project structure

```
app/
  api/geocode/     # GET /api/geocode — keyless NH-only town search proxy
  not-found.tsx    # custom 404 page
  page.tsx         # dashboard (weather hero, news, markets, fuel)
  fuel/            # weekly prices, prediction, calculator, history table
  weather/         # current conditions, 7-day forecast, alerts, town search
  stocks/          # all 20 tickers with sparklines and sector filter
  stocks/more/     # full list with sector filter pills
components/
  NavLinks.tsx      # active-pill routing
  ThemePicker.tsx   # 5-theme cookie-based switcher
  WeatherSearchIcon.tsx  # magnifying-glass toggle for town search
  NewsCard.tsx      # tabbed NH / USA / Global headlines
  FuelCalculator.tsx # interactive fill-up & commute estimator
  FuelHistory.tsx   # last 8 weeks price table
  PriceChart.tsx    # Recharts chart with timeframe buttons
  Sparkline.tsx     # server-rendered inline SVG
  StockRow.tsx      # single stock row with sparkline
  StockStatus.tsx   # data source label
  VerdictBadge.tsx  # good/wait/neutral pill
lib/
  config.ts         # app constants, NH_TOWNS (12 towns)
  cache.ts          # in-process TTL cache
  predict.ts        # fuel signal heuristic
  session.ts        # auth seam (always guest in v1)
  types.ts          # all TypeScript types
  format.ts         # usd, pct, shortDate, weekday helpers
  theme.ts          # theme definitions and cookie name
  weather-icons.ts  # WMO code → emoji icon mapping
  weather-forecast.ts  # day card builder with full-sentence descriptions
  weather-search.ts # town matching, NH geocode filter, param parsing
  sources/
    eia.ts          # fuel data (fixture + live EIA)
    weather.ts      # forecast with alerts (fixture + live Open-Meteo)
    stocks.ts       # 20-symbol synthetic fixture + optional local capture
    news.ts         # RSS feeds (NYT, BBC) + NHPR fixture fallback
    weather-range.ts  # statewide temp spread from 12 towns
  *.test.ts         # 4 Vitest suites (predict, format, stocks, weather-search)
fixtures/
  weather.json      # Concord forecast (Open-Meteo, 2026-12-13)
  weather-towns.json  # 11 other NH towns (same date)
  fuel.json         # EIA weekly readings (60 points)
  stocks.json       # 20-symbol synthetic baseline
  news.json         # 12 headlines (NHPR, NYT, BBC)
scripts/
  fetch_stocks.py    # Twelve Data capture (gitignored output)
  gen_stock_fixture.py  # offline synthetic fixture generator
docs/
  data-sources.md
  legal-notes.md
agents/
  agent-1-sanity.md
  agent-2-simplicity.md
  agent-3-guidelines.md
```

## Deployment

The app runs on a VPS behind a Cloudflare tunnel for remote access and
can be presented locally on any machine with Node.js.

```bash
npm ci
npm run build
npm start          # listens on :3000
```

- **Remote:** A `cloudflared` tunnel (trycloudflare.com) provides the public
  URL — accessible from anywhere but may be blocked on some campus networks.
- **Local:** http://localhost:3000 works with no network whatsoever.
- **Hotspot fallback:** If campus blocks the tunnel, connect a phone hotspot
  and use the same URL.

The app is managed via systemd (`nh-fuel-markets.service`). Fixtures ensure
the demo never depends on API availability.

## Legal

Official APIs only, non-commercial, with attribution and disclaimers. Details
in `docs/legal-notes.md`.
