# NH Fuel & Markets — documentation

A simple New Hampshire dashboard for fuel prices, weather, and markets.

- **Gasoline** and **diesel** — New England weekly retail prices, with a
  short-term "good time to fill up?" read, a fill-up & commute calculator, and a
  breakdown of how the signal is calculated.
- **Weather** — current conditions and a 7-day outlook for twelve NH towns
  (Concord by default, `/weather?town=<id>`), plus a search box for any
  New Hampshire town.
- **Stocks** — a small curated watchlist; sample data by default, with an
  optional local Twelve Data capture (see the stock-fixtures note below).

Guest mode only: anyone with the link can view it. Accounts are planned for a
later version.

---

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000. That's it — it runs on built-in fixture data with no
API keys.

Run the tests with `npm test` (or `npm run test:watch`).

Optional live data:

```bash
cp .env.example .env.local
# set USE_LIVE_DATA=1 and add a free EIA key
npm run dev
```

---

## What each page shows

**Dashboard (`/`)** — four cards: gasoline, diesel, weather, and stocks. Each
card links to its detail page.

**Fuel (`/fuel`)** — for gasoline and diesel:
- the latest price per gallon,
- the change from last week,
- a verdict badge ("Reasonable time to fill up", "Consider waiting", or
  "No strong signal"),
- the 4-week average and how the current price compares,
- a projected price for next week,
- a confidence label,
- a chart of the last 60 weekly readings, with 1M / 3M / 6M / 1Y / All
  timeframe buttons (All by default); the chart shows how many weeks are
  visible and the % change over them,
- a "How this signal is calculated" disclosure showing 1-week and 2-week
  momentum, comparison with the 4-week and 12-week averages, 8-week
  volatility, and the verdict/confidence thresholds.

Below the fuel blocks sits the **fill-up & commute calculator** — pick
gasoline or diesel, tank size (12–24 gallons), how full the tank is, your daily
commute miles and vehicle MPG, and it estimates what a fill-up costs today, what
the same fill would cost a week later at the projected price, the saving (or
extra cost) of waiting, the same fill a year ago, and your monthly commute cost
now vs a year ago. It is a heuristic estimate from the weekly New England
average — not your station's price — and is labeled as such.

**Weather (`/weather`)** — current temperature and condition, then seven daily
cards with highs, lows, and precipitation chance. A search box matches the
curated towns as you type and, for anything else, asks `GET /api/geocode`
(Open-Meteo's key-less geocoding, filtered to New Hampshire) — picking a result
opens `/weather?lat=…&lon=…&label=…`, a live forecast for that point. If a custom-point
forecast is unreachable, the page says so and shows Concord instead rather than
a blank screen.

**Stocks (`/stocks`)** — the 8 featured tickers, largest companies first, with
price, daily change, and a small trend line. A link opens `/stocks/more` with all
20 tracked symbols (mega-caps plus the SPY and XLE benchmarks) and sector pills
that filter the list via `/stocks/more?sector=<category>` (unknown or absent →
All; "Showing N of M tracked stocks", and row numbers keep the global size rank
even when filtered). **This is sample data** by default, not live quotes, and the
page says so. See the stock-fixtures note for the local capture option.

---

## How the fuel signal works

It is deliberately simple. For each fuel it compares the newest weekly price to:

1. the average of the last 4 weeks, and
2. the direction of the last 8 weeks.

Rules of thumb:

- **Good** — price is at least 1.5% below its 4-week average and not rising.
- **Wait** — price is at least 1.5% above its 4-week average and not falling.
- **No strong signal** — everything else.

Confidence is low/medium/high based on how much the weekly prices have been
jumping around. The page's "How this signal is calculated" disclosure also shows
1-week and 2-week momentum and how the price compares with its 12-week average.
This is a short-term heuristic, not a real forecast and not a guarantee.

---

## Where the data comes from

| Track | Source | Notes |
| --- | --- | --- |
| Gasoline & diesel | U.S. EIA | New England (PADD 1A) weekly averages |
| Weather | Open-Meteo | 12 NH towns, plus any NH town via keyless geocoding; free, CC BY 4.0; attribution in the footer |
| Stocks | Synthetic sample by default; optional local Twelve Data capture | 20 symbols; a capture stays gitignored and local-only |

Pump prices are regional averages for New England, not a specific station. There
is no free source for NH state-level daily pump prices, so the app does not
pretend to have one.

---

## Sample vs live data

- **Default:** the app uses files in `fixtures/`. Fuel is a real EIA capture
  from 2026-11-23; weather is a real Open-Meteo capture from 2026-12-11
  (Concord in `weather.json`, eleven more towns in `weather-towns.json`); stocks
  are a 20-symbol generated sample. Town search and custom `?lat=&lon=` forecasts
  are the exception: they call Open-Meteo live even in default mode (no key
  needed) and fall back to Concord with a visible note on failure.
- **Live:** set `USE_LIVE_DATA=1` and add `EIA_API_KEY` to `.env.local`. Fuel and
  the twelve curated towns then fetch from the real APIs. Stocks stay as sample
  data because live quotes need a provider whose license allows public display.
- **Stock fixtures:** the committed `fixtures/stocks.json` is a synthetic
  20-symbol baseline, regenerated offline with
  `python3 scripts/gen_stock_fixture.py` (seeded walks, no provider data).
  `python3 scripts/fetch_stocks.py` captures Twelve Data
  closes into `fixtures/stocks.local.json` (gitignored) using `TWELVE_API` in
  `.env.local`. The app prefers the local file when it exists, so the result is
  never committed; gitignore does not stop a running server from serving it, so
  keep it off public deployments. The page labels it "Delayed" instead of
  "Sample data". **Twelve Data's free tier is non-display: use this locally, not
  for the public demo.**

If a live fetch fails, the app logs a warning and falls back to the saved data so
a demo never breaks.

---

## Project layout

```
app/          pages, layout, and the /api/geocode route
components/   chart, calculator, town search, sparkline, verdict badge, stock rows
lib/          data sources, prediction logic, helpers (+ Vitest suites)
scripts/      fetch_stocks.py, gen_stock_fixture.py
fixtures/     saved fixture data
docs/         data-source and legal notes
agents/       reviewer-agent definitions and findings
vitest.config.ts  test configuration
```

---

## Deploying and remote access

It is a normal Next.js app running as a systemd service (`nh-fuel-markets.service`) behind Nginx and Cloudflare Tunnel:

```bash
npm run build
sudo systemctl restart nh-fuel-markets
```

### Checking the live HTTPS URL

To view the current active HTTPS link from any terminal:

```bash
npm run url
```

The systemd unit files and the Nginx config used in production live in
`deploy/`. The public URL is written to `PUBLIC_URL.txt`, which is gitignored.

### Security features implemented

1. **Edge HTTPS & DDoS mitigation (Cloudflare Tunnel)**:
   - Free, valid public TLS certificate (no browser warnings).
   - Origin IP is masked against direct port scans.
2. **Nginx reverse proxy & rate limiting**:
   - `limit_req_zone` protects against DoS and scraping (rate limited with burst buffer).
   - Connection limiting per IP (`limit_conn`).
   - Slowloris and buffer overflow protection (strict body and header timeouts).
   - Probe blocking for malicious scanning paths (`.env`, `.git`, `.php`, etc.).
   - `server_tokens off;` and `poweredByHeader: false` hide server technology details.
3. **Application security headers**:
   - `Strict-Transport-Security` (HSTS)
   - `X-Frame-Options: DENY` (anti-clickjacking)
   - `X-Content-Type-Options: nosniff` (anti-MIME sniffing)
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()`

---

## Limits and next steps

Current limits:
- New England regional fuel prices, not station-level.
- No accounts yet.
- Stocks are synthetic sample data unless a local Twelve Data capture was run
  (personal use only; the public demo keeps the synthetic fixture).
- No saved history beyond what the sources return.

Planned for v2:
- Accounts with personal stock watchlists.
- A properly licensed live stock feed.
- More energy tracks: heating oil, propane, natural gas, electricity.

---

## Credits and legal

Official APIs only, non-commercial use, with attribution:
- **EIA** — public-domain U.S. government data.
- **Open-Meteo** — CC BY 4.0 (forecasts and town geocoding; linked in the
  footer).
- **Stocks** — synthetic sample data, labeled. A local Twelve Data capture is
  delayed and non-commercial; keep it off public deployments.

Prices and signals are informational and may be delayed. Signals are heuristics,
not guarantees. Nothing here is financial or investment advice.

For details, see `docs/data-sources.md` and `docs/legal-notes.md`.
For a full technical reference, see `documentationai.md`.
