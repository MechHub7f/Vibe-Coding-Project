# documentationai — NH Fuel & Markets (v1)

This file is for AI agents and developers who need the complete, precise state of
the project. It intentionally over-documents. If you are a human looking for a
friendly overview, read `documentation.md` instead.

Last updated: 2026-12-11
Status: v1 complete, typechecks, builds, 93 tests reported passing plus a
concurrently added `weather-search` suite (4 Vitest suites total), all five
pages serve 200.
Deployment: Nginx + Cloudflare Tunnel, HTTPS, hardened (security work lives on
`feature/secure-remote-https-access`).

---

## 0. Hard rule for AI agents — do not delete required artifacts

**Never delete, blank, rename, or exclude any of these:**

- `documentation.md`
- `documentationai.md`
- `docs/data-sources.md`
- `docs/legal-notes.md`
- `agents/agent-1-sanity.md`
- `agents/agent-2-simplicity.md`
- `agents/agent-3-guidelines.md`

They are required project deliverables, not disposable generated files. A
simplicity or cleanup review may suggest removing or trimming them; that
suggestion is **overruled by the user**. Keep them present and keep them accurate
when behavior changes.

**You must also use the agents.** After each milestone, run the three reviewers
defined in `agents/` — sanity/correctness, simplicity/efficiency, and
guidelines/compliance — fix real findings, and record the results. Do not
substitute a self-review for them.

---

## 1. What this is

A New Hampshire-focused web dashboard that aggregates:

1. Gasoline prices (New England / PADD 1A, weekly, EIA)
2. Diesel prices (New England / PADD 1A, weekly, EIA)
3. Weather (twelve curated NH towns — Concord, Manchester, Nashua, Portsmouth,
   Dover, Durham, Keene, Lebanon, Hanover, Laconia, Plymouth, Berlin — 7-day
   forecast, Open-Meteo; Concord is the default town) plus a town search that
   geocodes any New Hampshire place through a keyless `/api/geocode` route
4. Stocks (curated watchlist, **synthetic sample data**; an optional local
   Twelve Data capture can replace the fixture — non-display license)

It produces a short-horizon heuristic signal for gasoline and diesel only, plus
an interactive fill-up & commute estimate derived from that signal.

Stack: Next.js 16.4.6 (App Router, Turbopack), React 19.3.1, TypeScript 5,
Tailwind CSS 4.3.5, Recharts 3.11.0, Vitest 5.1.2 (devDependency, tests via
`npm test`). Node 24.22.2, npm 11.19.1.

No database. No cron. No background jobs. No data written to disk at runtime.

---

## 2. Non-negotiable product constraints (from the user)

These must not be violated without explicit approval:

- Name: **NH Fuel & Markets**.
- Scope: **New Hampshire only**.
- v1 tracks: **gasoline, diesel, weather, stocks** only. Deferred: heating oil,
  propane, natural gas, electricity.
- Predictions: **gasoline and diesel only**. No stock predictions.
- Pump fuel granularity: **New England (PADD 1A) weekly**. There is no free NH
  state-level daily source; do not fake one.
- Auth: **guest mode only** is active. Multi-user is a *seam* for v2, not a
  built login system.
- Persistence: **no database**, **no rolling history**, **no cron writing data**.
  A TTL cache plus committed fixtures only.
- Data mode: **fixtures-first**. App must run with no keys. Live mode is opt-in.
- Hosting: local for v1; must remain deployable to an Oracle VPS later.
- Legal: **official APIs only**, non-commercial, attribution + disclaimers.
- Code style: prefer the simpler, more efficient implementation.

---

## 3. Repository map

```
/home/rbl/Vibe-Coding-Project
├── app/
│   ├── api/geocode/route.ts  GET /api/geocode — keyless NH-only town search
│   ├── globals.css           Tailwind import + light color scheme
│   ├── layout.tsx            Root layout, header nav, footer, metadata
│   ├── page.tsx              "/" dashboard — 4 summary cards
│   ├── fuel/page.tsx         "/fuel" gasoline + diesel, stats, charts
│   ├── weather/page.tsx      "/weather" town search + current + 7-day outlook
│   ├── stocks/page.tsx       "/stocks" featured list + sparklines
│   └── stocks/more/page.tsx  "/stocks/more" full tracked list, sector filter
├── components/
│   ├── PriceChart.tsx        Client component, Recharts line chart with
│   │                         1M/3M/6M/1Y/All timeframe buttons (fuel only)
│   ├── FuelCalculator.tsx    Client component, interactive fill-up & commute
│   │                         estimate (fuel)
│   ├── WeatherSearch.tsx     Client component, debounced town search box
│   │                         (weather; curated match + /api/geocode)
│   ├── Sparkline.tsx         Server component, inline SVG sparkline (stocks)
│   ├── StockRow.tsx          Server component, one ranked stock row
│   ├── StockStatus.tsx       Server component, sample/delayed banner
│   └── VerdictBadge.tsx      Server component, colored verdict pill
├── lib/
│   ├── cache.ts              In-process Map cache with TTL
│   ├── config.ts             Constants, env flags, NH_TOWNS town table
│   ├── format.ts             usd(), pct(), shortDate(), weekday(), round()
│   ├── predict.ts            Fuel signal heuristic (the core logic)
│   ├── session.ts            Auth seam — always guest in v1
│   ├── weather-search.ts     Town matching, NH geocode filter, param parsing
│   ├── types.ts              All shared domain types
│   ├── predict.test.ts       Vitest: predictor (14 tests)
│   ├── format.test.ts        Vitest: formatters (14 tests)
│   ├── weather-search.test.ts Vitest: town search helpers (13 tests)
│   └── sources/
│       ├── eia.ts            EIA fetch + fixture fallback
│       ├── weather.ts        Open-Meteo fetch + per-town fixture fallback
│       ├── stocks.ts         Committed fixture, or gitignored local capture
│       └── stocks.test.ts    Vitest: fixture integrity (65 tests)
├── fixtures/
│   ├── fuel.json             Real EIA capture, 60 weekly points per series
│   ├── weather.json          Real Open-Meteo capture, Concord, 7 days
│   ├── weather-towns.json    Real Open-Meteo capture, 11 other towns, 7 days
│   ├── stocks.json           Committed synthetic baseline, 20 quotes × 30 days
│   └── stocks.local.json     Optional gitignored Twelve Data capture (local only)
├── scripts/
│   ├── fetch_stocks.py       Writes fixtures/stocks.local.json
│   └── gen_stock_fixture.py  Regenerates the synthetic fixtures/stocks.json
│                             offline (seeded random walks, no provider data)
├── docs/
│   ├── data-sources.md       Free vs paid options, endpoints, series IDs
│   └── legal-notes.md        ToS, attribution, disclaimers, privacy
├── agents/                    Review-agent definitions + v1 findings
│   ├── agent-1-sanity.md
│   ├── agent-2-simplicity.md
│   └── agent-3-guidelines.md
├── .env.example              USE_LIVE_DATA, EIA_API_KEY, TWELVE_API
├── .gitignore                Ignores node_modules, .next, .env*, etc.
├── package.json              scripts: dev, build, start, typecheck, test, test:watch
├── tsconfig.json
├── vitest.config.ts          Vitest: node environment, "@/" alias, *.test.ts
├── postcss.config.mjs        Tailwind 4 PostCSS plugin
├── README.md
├── documentation.md          Human documentation
├── documentationai.md        This file
├── Part1.md                  Pre-existing class assignment file (untouched)
├── The assgment.md           Pre-existing class assignment file (untouched)
└── Nov.23.stuff tuck talked about  Pre-existing notes (untouched)
```

No `next.config.ts` exists (removed deliberately; Next runs without it).

---

## 4. Rendering and request flow

All five pages declare:

```ts
export const dynamic = "force-dynamic";
```

This is intentional. In live mode the fetches use `cache: "no-store"`, which would
opt out of static generation anyway; `force-dynamic` makes the behavior explicit
and guarantees live mode is never frozen in a build-time snapshot. Build output
confirms `/`, `/fuel`, `/weather`, `/stocks`, `/stocks/more` are `ƒ (Dynamic)`;
only the framework shells (`/_not-found`, `/_global-error`) are static.

Request flow for a page:

1. Page server component runs on each request.
2. The home page calls all three loaders with `Promise.all`; `/fuel` calls only
   `getFuelSnapshot()`; `/weather` calls `getWeatherSnapshot(town.id)` for
   `?town=` (defaulting to Concord) or `getWeatherSnapshotForCoords()` for
   `?lat=&lon=` (always a live, keyless Open-Meteo fetch — see §6.2); `/stocks`
   and `/stocks/more` call only `getStocksSnapshot()` (`/stocks` also calls
   `getSession()`).
3. `lib/cache.ts` returns a cached value if younger than 1 hour; otherwise the
   loader runs.
4. Loader either returns a fixture (default) or fetches live data.
5. Page passes data into server-rendered JSX.
6. The only client components are the interactive widgets:
   `components/PriceChart.tsx` (chart timeframe buttons),
   `components/FuelCalculator.tsx` (fill-up & commute inputs), and
   `components/WeatherSearch.tsx` (debounced town search), each marked
   `"use client"` and receiving only serializable props (`SeriesPoint[]`,
   `FuelPrediction`, `activeTownId`). Everything else — pages and the remaining
   components — stays a server component. The search box also calls the
   server-side `GET /api/geocode` route.

---

## 5. Domain types (`lib/types.ts`)

```ts
export type SeriesPoint = { date: string; value: number }; // ISO YYYY-MM-DD
export type FuelId = "gasoline" | "diesel";

export type FuelSeries = {
  id: FuelId;
  label: string;
  region: string;
  unit: string;
  points: SeriesPoint[]; // ascending, weekly
};

export type FuelSnapshot = {
  gasoline: FuelSeries;
  diesel: FuelSeries;
  source: string;
  retrievedAt: string; // ISO datetime
};

export type Verdict = "good" | "wait" | "neutral";

export type FuelPrediction = {
  current: number;
  changePct7d: number;
  changePct2w: number;       // two-week momentum (less noisy than 1 week)
  avg4w: number;
  vsAvg4wPct: number;
  avg12w: number | null;     // null when fewer than 12 weeks of data
  vsAvg12wPct: number | null;
  vsYearAgoPct: number | null;
  trend7d: number;       // projected price one week ahead
  trendPct7d: number;
  volatility: number;    // stdev of weekly % changes over the last 8 weeks
  verdict: Verdict;
  confidence: "low" | "medium" | "high";
  headline: string;
  detail: string;
};

export type WeatherDay = {
  date: string;
  minF: number;
  maxF: number;
  precipProb: number;
};

export type WeatherSnapshot = {
  location: string;
  currentTempF: number;
  currentCondition: string;
  days: WeatherDay[];
  source: string;
  retrievedAt: string;
};

export type StockQuote = {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  points: SeriesPoint[]; // ascending, daily
  category: string;      // sector label used by the /stocks/more filter pills
};

export type StocksSnapshot = {
  quotes: StockQuote[];
  source: string;
  retrievedAt: string;
};
```

Note: `prevWeek` was deliberately removed from `FuelPrediction` because no
consumer displayed it.

---

## 6. Data sources

### 6.1 EIA — gasoline and diesel

- Endpoint: `https://api.eia.gov/v2/petroleum/pri/gnd/data/`
- Dataset: `petroleum/pri/gnd` (Gasoline and Diesel Retail Prices).
- Series IDs (New England, PADD 1A):
  - Gasoline: `EMM_EPMR_PTE_R1X_DPG`
  - Diesel: `EMD_EPD2D_PTE_R1X_DPG`
- Query params used: `frequency=weekly`, `data[0]=value`,
  `facets[series][]=<id>`, `sort[0][column]=period`,
  `sort[0][direction]=desc`, `length=60`, `api_key=<key>`.
- Auth: free key from https://www.eia.gov/opendata/register.php. The public
  `DEMO_KEY` also works for low-volume requests and was used to generate
  fixtures.
- Response shape used: `response.data[].{period, value}`.
- Post-processing: map `value` to number (`null` → `NaN`), filter non-finite or
  `<= 0`, sort ascending by `period`. Throw if zero usable rows so the caller's
  catch falls back to the fixture.
- Contract: "Source: U.S. Energy Information Administration (EIA)"; public-domain
  U.S. government data.

### 6.2 Open-Meteo — weather

- Endpoint: `https://api.open-meteo.com/v1/forecast`
- Locations: the twelve towns in `NH_TOWNS` (`lib/config.ts`), each with its own
  `latitude`/`longitude`. Concord is the default
  (`DEFAULT_TOWN_ID = "concord"` — `latitude=43.2081`, `longitude=-71.5376`);
  the others are Manchester, Nashua, Portsmouth, Dover, Durham, Keene, Lebanon,
  Hanover, Laconia, Plymouth, and Berlin (full table in §12). The page selects a
  town with `/weather?town=<id>` (`findTown()` falls back to Concord for unknown
  ids).
- Custom coordinates: `/weather?lat=…&lon=…&label=…` bypasses the curated list
  and calls `getWeatherSnapshotForCoords()` (cache key
  `weather:coords:<lat>,<lon>`). This path **always** fetches live — Open-Meteo
  needs no key, so it works in fixtures-first mode too — and returns `null` on
  failure, in which case the page shows a visible notice and falls back to the
  Concord fixture (there is no fixture for an arbitrary point).
- Town search: `GET /api/geocode?q=<name>` proxies
  `https://geocoding-api.open-meteo.com/v1/search` (no key, 5s timeout) and
  filters results to `country_code === "US"` and `admin1 === "New Hampshire"` in
  `filterNhPlaces()`, so only NH places are offered. Upstream failure returns
  `{ places: [], offline: true }` with HTTP 200 (never a 500) so the client can
  fall back to the curated list.
- Params used: `current=temperature_2m,weather_code`,
  `daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max`,
  `temperature_unit=fahrenheit`, `timezone=America/New_York`,
  `forecast_days=7` (plus the town's coordinates).
- No key. License: CC BY 4.0. The footer links both Open-Meteo and the license
  and notes values are rounded.
- WMO weather codes are mapped to short labels via a local `WEATHER_CODES` table.
- Post-processing: round temps and precip to integers.

### 6.3 Stocks — fixture-backed, synthetic by default

`lib/sources/stocks.ts` performs **no network request**. It returns the
committed `fixtures/stocks.json`, or `fixtures/stocks.local.json` when a local
capture exists (gitignored, so it is never committed). Gitignore does not stop a
running server from serving the file, so keep it off public deployments. The app
labels the snapshot via `isSampleSource()`; synthetic data shows:

> Sample data for demonstration — not live market quotes.

and a real capture shows "Delayed daily closes for context only", with Twelve
Data linked in the footer.

Reason: displaying a provider's quotes on a public page is redistribution.
Stooq's terms forbid it; Yahoo/Google scraping violates their ToS.
`scripts/fetch_stocks.py` can capture Twelve Data daily closes for **local,
personal use**, but Twelve Data's free Basic plan is **non-display** — it must
not be deployed to the public demo. A paid/display-licensed provider (Polygon,
Alpaca, paid Finnhub, etc.) is required before serving real quotes publicly.

`WATCHLIST` in `scripts/gen_stock_fixture.py` (and the mirror list in
`scripts/fetch_stocks.py`) is the canonical list: 20 large caps and ETFs in size
order (largest first). The first `FEATURED_COUNT` (8) appear on `/stocks`; all 20
on `/stocks/more`, which filters them into 8 sectors via `category`
(Market, Technology, Consumer, Energy, Financials, Automotive, Retail,
Healthcare).

### 6.4 Deferred tracks

Heating oil, propane, natural gas, electricity are documented in
`docs/data-sources.md` but not implemented. All are available from EIA, so
`lib/sources/eia.ts` can be extended without a new provider.

---

## 7. Fixtures

Committed static files. Not a rolling archive; never written at runtime.

### fuel.json

- Captured 2026-11-23 from EIA.
- 60 weekly points per series, ascending, 2025-09-29 → 2026-11-16.
- Latest: gasoline `3.908`, diesel `6.225`.
- `source`: "U.S. Energy Information Administration (EIA)".
- The 60 points exist because the predictor uses `points.length - 53` for the
  year-ago comparison.

### weather.json

- Captured 2026-11-23 → re-captured 2026-12-11 from Open-Meteo (Concord).
- `location`: "Concord, NH"; `currentTempF`: 35; `currentCondition`: "Clear".
- 7 days, 2026-12-11 → 2026-12-17.
- `retrievedAt`: `2026-12-11T22:42:05.642Z`.
- `source`: "Open-Meteo".

### weather-towns.json

- Real Open-Meteo captures from 2026-12-11, same shape as `weather.json`.
- Two capture batches, both 7 days 2026-12-11 → 2026-12-17, all "Clear":
  - `2026-12-11T22:42:05.642Z` — `manchester` (37°F), `portsmouth` (35°F),
    `keene` (37°F), `lebanon` (34°F), `berlin` (29°F).
  - `2026-12-11T22:54:10Z`–`22:54:11Z` — `nashua` (38°F), `dover` (34°F),
    `laconia` (32°F), `plymouth` (33°F), `hanover` (34°F), `durham` (35°F).
- Eleven non-default towns in total; Concord lives in `weather.json`.
- `lib/sources/weather.ts` serves each curated town from this file, falling back
  to the Concord fixture if a key were missing.
- Never hand-edit; re-capture from Open-Meteo if regenerating.

### stocks.json

- Synthetic, generated offline by `scripts/gen_stock_fixture.py` (default
  committed state). No provider closes are used as seeds.
- 20 quotes × 30 weekday points, ending 2026-11-20, ordered largest first.
- SPY 683.68, NVDA 126.72, MSFT 388.24, AAPL 350.93, …, JNJ 158.33.
- `category` is one of exactly 8 sectors: Market, Technology, Consumer, Energy,
  Financials, Automotive, Retail, Healthcare (XLE is "Energy").
- Regenerated offline with `python3 scripts/gen_stock_fixture.py` (seeded random
  walks over hand-picked start prices; it never reads a provider capture).
- `source`: "Sample data (synthetic) — not live market quotes".

### stocks.local.json

- Optional, **gitignored**. `python3 scripts/fetch_stocks.py` writes it with 30
  daily closes per symbol from Twelve Data (`source`: "Twelve Data — delayed
  daily closes").
- `lib/sources/stocks.ts` prefers it over the committed baseline; the next
  request picks it up (no rebuild).
- Never commit or deploy it: Twelve Data Basic is non-display. Local/personal
  use only.

If you regenerate fixtures, use a script and keep the normalized shapes above.
Do not hand-edit prices.

---

## 8. Prediction algorithm (`lib/predict.ts`)

Input: `FuelSeries` with ascending weekly `points`.

Given `values = points.map(p => p.value)`, `n = values.length`:

```
current   = values[n-1]
prevWeek  = values[n-2]                      (or current if n < 2)
prevTwoWeeks = values[n-3]                   (or current if n < 3)
avg4w     = mean(values.slice(-4))           (includes current)
avg12w    = mean(values.slice(-12))          (or null if n < 12)
yearAgo   = values[n-53]                     (or null if n < 53)
changePct7d   = (current - prevWeek) / prevWeek * 100
changePct2w   = (current - prevTwoWeeks) / prevTwoWeeks * 100
vsAvg4wPct    = (current - avg4w) / avg4w * 100
vsAvg12wPct   = (current - avg12w) / avg12w * 100   (nullable)
vsYearAgoPct  = (current - yearAgo) / yearAgo * 100   (nullable)
```

Trend, over the last 8 points:

```
slope      = least-squares slope with x = index 0..7
trend7d    = current + slope          // projected price one week ahead
trendPct7d = slope / current * 100
```

Volatility:

```
weeklyChanges = percent change between consecutive points in the 8-point window
volatility    = population standard deviation of weeklyChanges
```

Confidence:

```
n < 12 || volatility > 3   -> "low"
volatility > 1.5           -> "medium"
otherwise                  -> "high"
```

Verdict thresholds:

```
if vsAvg4wPct <= -1.5 and trendPct7d <=  0.1 -> "good"
if vsAvg4wPct >=  1.5 and trendPct7d >= -0.1 -> "wait"
otherwise                                    -> "neutral"
```

Headlines:

```
good    -> "Reasonable time to fill up"
wait    -> "Consider waiting"
neutral -> "No strong signal"
```

Detail text is generated from the verdict and percentages; for example "regular
gasoline is 4.2% below its 4-week average and easing."

### Current computed output (real fixture, 2026-11-16)

These values reflect the fuel fixture captured 2026-11-23 (unchanged by the
2026-12-11 weather re-capture). Re-check them if the fixtures are regenerated.

| Metric | Gasoline | Diesel |
| --- | ---: | ---: |
| current | 3.908 | 6.225 |
| previous week | 4.060 | 6.349 |
| change 7d | -3.74% | -1.95% |
| 4-week average | 4.078 | 6.353 |
| vs 4-week average | -4.17% | -2.01% |
| year ago (2025-11-17) | 2.980 (+31.14%) | 4.021 (+54.81%) |
| 8-week slope | -0.061071 | -0.032786 |
| projected next week | 3.847 (-1.56%) | 6.192 (-0.53%) |
| volatility | 0.973 | 0.700 |
| confidence | high | high |
| verdict | good | good |

### Important assumptions / limitations

- `n-2` and `n-53` assume a dense weekly series with no missing weeks. EIA data is
  currently complete. If a week is missing, year-ago comparisons shift. A
  date-based lookup would be more robust; it was deliberately not added to keep
  the code simple, given the data is dense.
- The heuristic is short-horizon and explicitly not a guarantee.
- Year-over-year percentage can be large and is shown separately; it does not
  affect the verdict.

---

## 9. Caching (`lib/cache.ts`)

```ts
const store = new Map<string, { expiresAt: number; value: unknown }>();

export async function cached<T>(key, ttlMs, load): Promise<T> {
  // return hit if not expired; otherwise await load(), store, return
}
```

- TTL: `DATA_TTL_MS = 60 * 60 * 1000` (1 hour), from `lib/config.ts`.
- Keys: `"fuel"`, `"weather:<townId>"` (one entry per curated town, e.g.
  `weather:concord`, `weather:berlin`), and `"weather:coords:<lat>,<lon>"` for
  custom-point forecasts (3-decimal rounding).
- Stocks does not use the TTL cache; it reads the fixture (or local capture) at
  request time, deduped per request with React `cache()`.
- This is a cache, not storage. Entries expire and are replaced. Nothing is
  written to disk.

---

## 10. Auth seam (`lib/session.ts`)

```ts
export type Session =
  | { kind: "guest" }
  | { kind: "user"; userId: string; name: string; symbols: string[] };

export function getSession(): Session {
  return { kind: "guest" };
}
```

- v1 always returns a guest.
- `app/stocks/page.tsx` calls `getSession()` to choose the watchlist label
  ("Curated guest watchlist" vs "Your watchlist"). This keeps the seam live
  rather than dead code.
- No login routes, no password handling, no user table. v2 replaces
  `getSession()`.

---

## 11. Pages and components

### `app/layout.tsx`

- Metadata title template `%s · NH Fuel & Markets`.
- Description: "New England (PADD 1A) fuel prices, weather, and markets for New
  Hampshire."
- Header: app name + nav (`/`, `/fuel`, `/weather`, `/stocks`).
- Footer:
  - Guest mode, NH focus, pump fuel is New England (PADD 1A).
  - "Informational only and may be delayed. Signals are short-term heuristics,
    not guarantees. Not financial or investment advice."
  - Links: EIA, Open-Meteo, CC BY 4.0 license; stocks labeled sample data.

### `app/page.tsx` (`/`)

- `force-dynamic`.
- Fetches all three snapshots with `Promise.all`.
- Predicts gasoline and diesel.
- Four cards using a shared `CARD` class constant:
  - Gasoline: price, verdict badge, detail.
  - Diesel: price, verdict badge, detail.
  - Weather: current temp, condition, outlook length.
  - Stocks: SPY price, change % (2 decimals), "last close"; guards empty quotes.
- Footnote: New England regional averages, data through the earliest of the two
  fuels' latest dates, heuristics not guarantees.

### `app/fuel/page.tsx` (`/fuel`)

- `force-dynamic`.
- Predicts both fuels.
- `FuelBlock` renders: label/region/unit, verdict badge, price, week-over-week
  change (rose if rising, emerald if falling), detail text, 4 stats (4-week
  average, vs 4-week average, next week projected, confidence), optional
  year-ago line, a `<details>` disclosure "How this signal is calculated"
  (1-week and 2-week momentum, vs 12-week average, 8-week volatility with the
  confidence readout, and the verdict/confidence thresholds), and a Recharts
  `PriceChart` (240px).
- Below the fuel blocks it renders `<FuelCalculator gasoline={…} diesel={…} />`.
- `dataAsOf` uses the earliest of the two series' last point dates (not
  `retrievedAt`), so "data through Nov 16" is true for both fuels.
- Colors: gasoline `#0f766e`, diesel `#b45309`.

### `app/weather/page.tsx` (`/weather`)

- `force-dynamic`. `searchParams` is an awaited
  `Promise<{ town?; lat?; lon?; label? }>`; `parseWeatherParams()` splits it
  into either a curated town or a coordinate pair (malformed/out-of-range
  coordinates are dropped), then `findTown(townId)` resolves the town
  (unknown/absent → Concord).
- With coordinates: `getWeatherSnapshotForCoords()` (live, keyless); on `null`
  it shows an amber `role="status"` notice — "Live forecast for X is
  unreachable — showing Concord, NH instead." — and renders the Concord
  fixture. Heading becomes the coordinate label, subtitle "Live forecast".
- `<WeatherSearch>` box (the only town picker — no preset pill buttons).
- Town pill nav links to `/weather?town=<id>` for each of the twelve
  rendered directly as pill buttons (removed in the facelift).
  coordinate view is shown).
- Current card: location, town region (or coordinate subtitle), current temp,
  condition, heating-demand note.
- 7-day grid: weekday, high, low, precip probability ("% precip").
- Source + as-of line.

### `app/api/geocode/route.ts` (`GET /api/geocode?q=…`)

- Dynamic route handler (not a page) proxying Open-Meteo's key-less geocoding
  API with a 5s timeout.
- `filterNhPlaces()` keeps only `country_code === "US"` &&
  `admin1 === "New Hampshire"` with finite coordinates, so the NH-only scope
  holds even though the upstream returns every same-named town on earth.
- Queries under 2 characters, and any upstream failure/timeout, return
  `{ places: [], offline: true|false }` with HTTP 200 — the route never 500s.

### `app/stocks/page.tsx` (`/stocks`) and `/stocks/more`

- Both `force-dynamic`, sharing `StockRow` and `StockStatus`.
- Amber banner switches between sample and delayed wording via
  `isSampleSource()`.
- `/stocks` shows the first `FEATURED_COUNT` (8) quotes and links to
  `/stocks/more` when more exist; `/stocks/more` shows every quote by default.
- `/stocks/more` reads `searchParams` (`Promise<{ sector?: string }>`) and
  renders sector pills built from the fixture's distinct `category` values at
  `/stocks/more?sector=<category>`. Unknown or absent `sector` → "All".
  It shows "Showing N of M tracked stocks", and row numbers come from a
  `rankOf` map so they keep the **global** size rank when a sector is filtered.
- Fixture order is the ranking (largest first).
- Rows: rank, symbol, name · category, price, change % (2 decimals),
  `Sparkline` (hidden on mobile).
- Source + "last close" date from the final quote point.

### `components/PriceChart.tsx`

- `"use client"`, Recharts `LineChart` with grid, axes, tooltip.
- Props: `data`, `color`, `height`. No `compact` variant.
- Timeframe buttons `1M / 3M / 6M / 1Y / All` (weeks 4 / 12 / 26 / 52 / 0;
  default `All`), `aria-pressed` on the active one. The visible slice is
  `data.slice(-weeks)`; the header shows the visible length ("N weeks") and the
  % change across it, and the Y axis (`domain={["auto","auto"]}`) re-scales per
  range.
- Only imported by `/fuel`.

### `components/FuelCalculator.tsx`

- `"use client"`, imported only by `/fuel`; receives the two `FuelPrediction`
  objects (serializable).
- Controls: fuel type (gasoline/diesel), tank size select (12/15/18/21/24 gal,
  default 15), fuel-in-tank buttons (Empty / ¼ / ½ / ¾, default ½), daily
  commute miles (default 25) and vehicle MPG (default 28).
- Derives `gallons = tank × (1 − level)` and computes: fill-up cost today,
  the same fill one week later at `trend7d`, "Saved by waiting" / "Extra cost of
  waiting", the same fill a year ago (recovered as
  `price / (1 + vsYearAgoPct/100)`; "—" when `vsYearAgoPct` is null), and
  monthly commute cost now vs a year ago from `miles/mpg × 30`. Commute rows are
  gated on sane inputs (0–500 mi/day, 0–100 mpg).
- All math runs in the browser from the weekly regional average; nothing is
  stored or sent anywhere, and the UI says it is an estimate, not your station's
  price and not financial advice.

### `components/WeatherSearch.tsx`

- `"use client"`, rendered only by `/weather`; prop `activeTownId` (empty
  string while a custom coordinate view is shown).
- Debounced (300 ms) `fetch("/api/geocode?q=…")`; curated-town matches come
  from `matchTowns()` (substring on name / shortLabel / region) and are shown
  even with no network, so the box degrades to an offline curated list.
- Merges curated + geocoded suggestions (geocoded entries whose name duplicates
  a curated one are dropped), capped at 8; each suggestion navigates via
  `router.push()` to `/weather?town=…` or `/weather?lat=…&lon=…&label=…`.
- `Enter` picks the first suggestion, `Escape` closes the list; combobox
  ARIA attributes (`role`, `aria-expanded`, `aria-controls`, `aria-selected`).
- When the geocode lookup fails it shows "Live town search is unreachable right
  now — showing our curated New Hampshire list."

### `components/Sparkline.tsx`

- Server component, no client JS, no library.
- Pure `<svg><polyline>` normalized to min/max.
- Returns `null` for fewer than 2 points.
- Only imported by `StockRow` (`/stocks` and `/stocks/more`).

### `components/VerdictBadge.tsx`

- Server component.
- Color mapping: good = emerald, wait = amber, neutral = slate.

---

## 12. Configuration and environment

`.env.example`:

```
USE_LIVE_DATA=0
EIA_API_KEY=
TWELVE_API=
```

`lib/config.ts`:

```ts
export const APP_NAME = "NH Fuel & Markets";
export const REGION_LABEL = "New England";
export const FUEL_UNIT = "USD/gal";
export const DATA_TTL_MS = 60 * 60 * 1000;
export const USE_LIVE_DATA = process.env.USE_LIVE_DATA === "1";
export const EIA_API_KEY = process.env.EIA_API_KEY ?? "";
```

`NH_TOWNS` in `lib/config.ts` (twelve towns, default first, each
`{ id, name, shortLabel, latitude, longitude, region }`):

| id | name | region | lat, long |
| --- | --- | --- | --- |
| `concord` (default) | Concord, NH | Merrimack Valley | 43.2081, -71.5376 |
| `manchester` | Manchester, NH | Southern NH | 42.9956, -71.4548 |
| `nashua` | Nashua, NH | Southern NH | 42.7651, -71.4675 |
| `portsmouth` | Portsmouth, NH | Seacoast | 43.0718, -70.7626 |
| `dover` | Dover, NH | Seacoast | 43.1979, -70.8767 |
| `durham` | Durham, NH | Seacoast | 43.137, -70.9292 |
| `keene` | Keene, NH | Monadnock | 42.9337, -72.2787 |
| `lebanon` | Lebanon, NH | Upper Valley | 43.6362, -72.2531 |
| `hanover` | Hanover, NH | Upper Valley | 43.7023, -72.2873 |
| `laconia` | Laconia, NH | Lakes Region | 43.5278, -71.3626 |
| `plymouth` | Plymouth, NH | White Mountains | 43.7553, -71.6879 |
| `berlin` | Berlin, NH | North Country | 44.4687, -71.1843 |

Also exported: `type TownId`, `DEFAULT_TOWN_ID: TownId = "concord"`, and
`findTown(id?)` (unknown/absent id → Concord).

There is **no `NH_LOCATION` constant** — it was replaced by `NH_TOWNS`; the
default town is reached through `DEFAULT_TOWN_ID` / `findTown()`.

Mode behavior:

| Source | Fixture condition | Live condition |
| --- | --- | --- |
| Fuel | `USE_LIVE_DATA !== "1"` or no `EIA_API_KEY` | both set |
| Weather (curated towns) | `USE_LIVE_DATA !== "1"` | `USE_LIVE_DATA === "1"` |
| Weather (custom `?lat=&lon=`) | never — no fixture exists | always (keyless) |
| Town search (`GET /api/geocode`) | never | always (keyless) |
| Stocks | committed baseline, or `stocks.local.json` if present | never |

On live failure, fuel and the curated towns log a warning and return their
fixture; a custom-point forecast returns `null` and the page falls back to
Concord with a visible notice.

`.gitignore` ignores `node_modules`, `.next`, `out`, `.env*` (except
`.env.example`), `*.tsbuildinfo`, `next-env.d.ts`, logs, `.DS_Store`,
`fixtures/stocks.local.json`, `fixtures/*.tmp`, `PUBLIC_URL.txt`, `__pycache__/`,
and `*.py[cod]`.

---

## 13. Commands

```bash
npm install         # install dependencies
npm run dev         # dev server on :3000
npm run typecheck   # tsc --noEmit
npm test            # vitest run (one-shot)
npm run test:watch  # vitest in watch mode
npm run build       # production build
npm start           # production server on :3000
```

Recorded state:

- `npm run typecheck` passes with no errors.
- `npm test`: **106 tests** across four suites — `lib/predict.test.ts` (14),
  `lib/format.test.ts` (14), `lib/sources/stocks.test.ts` (65 — 3
  source/label checks, `FEATURED_COUNT`, snapshot sanity, then 3 integrity tests
  per quote × 20), and `lib/weather-search.test.ts` (13 — `filterNhPlaces`,
  `matchTowns`, `parseWeatherParams`, `findTown`). Counts are static counts of
  the `it` blocks; the first three were reported green on 2026-12-11 — re-run
  `npm test` to confirm the whole set. They cover the predictor, formatters,
  fixture integrity, and town-search helpers — no UI or network tests.
- `npm run build` succeeds; routes are dynamic (ƒ).
- `/`, `/fuel`, `/weather`, `/stocks`, and `/stocks/more` all return HTTP 200
  (five pages), plus the keyless `GET /api/geocode?q=…` API route.
- Home shows gasoline `$3.908`, diesel `$6.225`, data through Nov 16.
- Fuel shows "Reasonable time to fill up", "Next week (projected)", the
  "How this signal is calculated" disclosure, and the fill-up & commute
  calculator (per `app/fuel/page.tsx`).
- Weather shows the town search box (no preset pills), `% precip` and as-of
  (per `app/weather/page.tsx`).
- `/stocks/more` shows the sector pills and "Showing N of 20 tracked stocks"
  (per `app/stocks/more/page.tsx`).
- Stocks shows the sample banner (or "Delayed" when a local capture is present),
  sparklines, and the fixture's last close (Nov 20 for the committed baseline).
- Footer contains the CC BY 4.0 license link.

---

## 14. Deployment (Oracle VPS, later)

The app is a standard Next.js Node server; no Vercel-only features.

```bash
npm ci
npm run build
npm start          # :3000
```

Recommended on the VPS:

- systemd service running `npm start` with `EIA_API_KEY` in the environment.
- Caddy or nginx in front for TLS.
- Oracle Always Free ARM (Ampere A1) is a good fit.
- Keep `fixtures/` deployed as an offline demo fallback.
- Do **not** deploy `fixtures/stocks.local.json`; with it absent, the app serves
  the synthetic baseline. Keep a real capture outside the deployed tree.
- With `USE_LIVE_DATA=1`, pages are dynamic, so no rebuild is needed when data
  changes.

---

## 15. Legal / compliance rules

- Official APIs only. No scraping (AAA, GasBuddy, Yahoo, Google).
- Non-commercial use only.
- Attribution: EIA (linked), Open-Meteo (linked + CC BY 4.0 license linked +
  "values rounded"), stocks labeled synthetic.
- Market data: synthetic sample by default, so the public demo has no
  redistribution issue. The optional Twelve Data capture is non-display and
  must stay local; do not deploy it publicly.
- No "buy this stock" language. Fuel signals are heuristics with a standing
  "not a guarantee / not financial or investment advice" disclaimer.
- No personal data collected in v1 (guest only).
- See `docs/legal-notes.md` for the full checklist.

---

## 16. Review history (v1)

Three full rounds of three independent reviewer agents were run. Definitions and
findings live in `agents/`.

Round 1 found:

- BLOCKER: static prerender meant live mode could never refresh. Fixed with
  `force-dynamic` (initially `revalidate`, then corrected).
- BLOCKER/RISK: fixtures were synthetic but attributed to real providers.
  Fixed by regenerating fuel/weather from the real APIs and labeling stocks as
  synthetic.
- VIOLATION: Stooq live mode conflicted with its redistribution terms. Removed;
  stocks are fixture-only.
- SHOULD-FIX: EIA null/empty handling; unreachable fallback. Fixed.
- SHOULD-FIX: recharts used for 36px sparklines. Replaced with a server SVG
  sparkline.
- SHOULD-FIX: fuel "good time to buy" wording vs disclaimer. Reworded the
  subtitle and disclaimer; kept the user-requested signal.
- NICE: unused `prevWeek`, unused `retrievedAt`, duplicate date parsing,
  `.gitignore` env coverage, missing as-of dates. All fixed. (The CC BY license
  link was missed here and caught in round 2.)

Round 2 confirmed the fixes and found:

- CC BY license link missing. Fixed.
- Fuel had no as-of date. Fixed (uses last data point).
- README overclaimed ISR/"committed" state. Fixed.
- Minor wording/robustness items. Fixed (trend-based wording, `> 0` value filter,
  last-close date).

Round 3 found no blockers or violations. It caught documentation
inconsistencies (CC BY credited in the wrong round, "only `/_not-found` is
static", request-flow overgeneralized, duplicate README entry, detail-text
example), plus:

- Fuel "data through" was derived from gasoline only. Fixed to use the earliest
  of both series' last dates.
- Live fetches had no timeout. Added `AbortSignal.timeout(8000)`.
- Home weather card had no as-of date. Added.
- `documentation.md` wording ("sample data", "quietly falls back"). Fixed.
- `agents/agent-2` overstated `retrievedAt` usage. Clarified.

The three-round history above covers v1 only. The 2026-12-11 batch (fill-up &
commute calculator, twelve-town weather selector with the town search box and
`GET /api/geocode` route, `/stocks/more` sector filter, regenerated weather/stock
fixtures, Vitest suites) is **not** reflected in `agents/*.md` — run the
three-reviewer loop before treating it as reviewed.

---

## 17. Known limitations

1. Pump prices are New England regional, not a specific NH station.
2. Stocks are synthetic sample data by default; an optional local Twelve Data
   capture is non-display and must not be deployed.
3. Year-ago, last-week, two-week, and 12-week lookups are index-based
   (`n-53`, `n-2`, `n-3`, `n-12`), assuming no missing weeks.
4. No persistence, so no long-term custom history beyond what the APIs return.
5. No authentication; guest only.
6. Tests cover the predictor, formatters, committed-fixture integrity, and
   town-search helpers (`npm test`, 4 suites / 106 static `it` blocks — 93
   reported passing before the `weather-search` suite landed) but not the live
   fetch paths, page rendering, or interactive widgets; verification is still
   typecheck + build + manual route checks.
7. Weather is a forecast only; no historical archive. Curated towns have
   committed fixtures; an arbitrary searched point does not — it is live-only
   and falls back to Concord when unreachable.
8. Fuel and weather fixtures are imported JSON and trusted: a malformed one
   would surface as a runtime error on the page. Stock *captures* are validated
   at read time (`isSnapshot`) and fall back to the baseline instead.

---

## 18. v2 roadmap (not implemented)

1. Real accounts: replace `getSession()`; per-user watchlists.
2. Licensed stock provider with public-display rights.
3. Add deferred EIA tracks: heating oil, propane, natural gas, electricity.
4. Date-based lookups for fuel metrics (tolerate missing weeks).
5. Optional alerts / notifications.
6. Privacy policy if accounts are added.
7. Extend the Vitest suites to source normalization (live fetch paths) and
   widget behavior — the predictor, formatters, and fixture integrity are
   already covered.

---

## 19. Instructions for future AI agents

- Preserve the constraints in section 2. Do not add a database, cron, scraping,
  or a half-built auth system.
- Never delete `documentation.md`, `documentationai.md`, `docs/`, or `agents/`.
  They are required deliverables; see section 0.
- Keep fixtures-first. The app must run with no keys.
- Keep the domain shapes in `lib/types.ts` stable; pages and fixtures depend on
  them.
- If you change the prediction math, update section 8 and the `agents` findings.
- Only the interactive widgets — `components/PriceChart.tsx` and
  `components/FuelCalculator.tsx` — may be client components (`"use client"`).
  Pages and every other component stay server components.
- Dates are ISO `YYYY-MM-DD` strings; format with `lib/format.ts` (UTC).
- After any change: `npm run typecheck`, `npm test`, `npm run build`, and curl
  all five routes.
- Run the three-reviewer loop described in `agents/` before declaring a
  milestone done.
- Do not present synthetic data as real. Label it.
