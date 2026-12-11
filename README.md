# NH Fuel & Markets

A New Hampshire dashboard for fuel prices, weather, and markets. Guest mode is
public and read-only; accounts are scaffolded for a later version.

## What it shows

- **Gasoline** and **diesel** — New England (PADD 1A) weekly retail prices, with a
  short-term "good time to fill up?" signal, a "How this signal is calculated"
  breakdown, and an interactive fill-up & commute calculator.
- **Weather** — current conditions and a 7-day outlook for twelve curated NH
  towns, plus a search box that geocodes any New Hampshire municipality on the
  fly while falling back to the curated list when offline.
- **Stocks** — 20 large companies and ETFs ranked by size, with the top 8 on
  `/stocks` and the full list on `/stocks/more`, where sector pills filter via
  `/stocks/more?sector=<category>`. Clearly labeled **sample data** by default
  (see "Stock fixtures" below before swapping in a real feed).

Predictions are simple, short-horizon heuristics (recent average + trend), not
guarantees. See `lib/predict.ts`.

## Quick start

```bash
npm install
cp .env.example .env.local   # optional; defaults to fixture data
npm run dev
```

Open http://localhost:3000.

Run the test suite (Vitest) with `npm test`, or `npm run test:watch` to watch.

## Data modes

- **Default (`USE_LIVE_DATA=0`)** — serves committed fixtures from `fixtures/`.
  Works offline and needs no keys. Fuel fixtures are real EIA readings captured
  2026-11-23; weather fixtures are real Open-Meteo forecasts captured 2026-12-11
  (Concord plus 11 other towns); stock fixtures are synthetic and labeled as
  sample data. Exception: searching a town outside the curated twelve (or a
  custom `?lat=&lon=`) fetches Open-Meteo live — still keyless — and falls back
  to Concord with a visible note if that fetch fails.
- **Live (`USE_LIVE_DATA=1`)** — fuel fetches from EIA (needs a free
  `EIA_API_KEY`) and weather fetches from Open-Meteo (no key). Stocks remain
  sample data because live quotes need a provider whose license permits public
  display (see `docs/data-sources.md`). Each source falls back to its fixture on
  failure.

### Stock fixtures

The committed `fixtures/stocks.json` is a 20-symbol **synthetic** baseline, so a
clean clone shows the full 8-on-`/stocks`, 20-on-`/stocks/more` experience.
Regenerate it offline with `python3 scripts/gen_stock_fixture.py` (seeded random
walks; it never reads provider data).

`python3 scripts/fetch_stocks.py` captures 30 daily closes per symbol from Twelve
Data into `fixtures/stocks.local.json` using `TWELVE_API` from `.env.local`. That
file is gitignored, and `lib/sources/stocks.ts` prefers it over the committed
baseline, so a capture is never committed. Gitignore does not stop a running
server from serving the file it finds, so keep it off public deployments. Pages
render dynamically, so the next request picks it up without a rebuild.

**Twelve Data's free Basic plan is for internal, non-display use.** Do not serve
a capture on the public demo; use it locally, or license a provider that permits
public display.

Fuel and weather responses are cached in-process for one hour (`lib/cache.ts`;
one cache entry per weather town); stocks are fixture-backed and deduped per
request with React `cache()`. Pages
render dynamically so live mode is always fresh. Nothing is persisted: no
database, no rolling history, no background jobs.

## Stock data

Stooq's terms forbid redistribution, so v1 ships synthetic sample quotes rather
than a ToS-violating feed. The Stocks page says so plainly. A licensed provider
can be dropped into `lib/sources/stocks.ts` later.

## Documentation

- `documentation.md` — human-friendly overview and usage.
- `documentationai.md` — exhaustive technical reference for AI agents.
- `agents/` — the three reviewer-agent definitions and their v1 findings.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm start          # production server
npm run typecheck  # TypeScript only
npm test           # vitest run (4 suites)
npm run test:watch # vitest in watch mode
```

## Project structure

```
app/
  api/geocode/     # GET /api/geocode — keyless NH-only town search proxy
  …                # dashboard, /fuel, /weather, /stocks, /stocks/more
components/          # PriceChart, FuelCalculator, WeatherSearch, Sparkline,
                     # StockRow, StockStatus, VerdictBadge
lib/
  config.ts          # app constants, data mode, EIA key, NH_TOWNS
  cache.ts           # in-process TTL cache
  predict.ts         # fuel signal heuristic
  session.ts         # auth seam (always guest in v1)
  weather-search.ts  # town matching, NH geocode filter, /weather param parsing
  sources/           # eia.ts, weather.ts, stocks.ts
  *.test.ts          # Vitest suites (predict, format, sources/stocks,
                     # weather-search)
fixtures/            # committed data (real EIA/Open-Meteo; synthetic stocks)
  weather-towns.json # per-town weather fallbacks for the 11 non-default towns
scripts/             # fetch_stocks.py (local capture),
                     # gen_stock_fixture.py (offline synthetic baseline)
docs/                # data-source + legal notes
agents/              # reviewer-agent definitions + v1 findings
vitest.config.ts     # Vitest config (node environment, "@" alias)
```

## Deploying to Oracle later

The app is a standard Next.js Node server, so nothing here is tied to a specific
host.

```bash
npm ci
npm run build
npm start          # listens on :3000
```

Run it under a process manager (systemd) behind Caddy or nginx for TLS, and put
`EIA_API_KEY` in the service environment. Oracle's Always Free ARM tier is a good
fit; keep `fixtures/` as a demo fallback.

## Legal

Official APIs only, non-commercial, with attribution and disclaimers. Details in
`docs/legal-notes.md`.
