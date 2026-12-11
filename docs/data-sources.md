# Data sources

Scope: New Hampshire, with pump fuel prices drawn from the New England (PADD 1A)
regional series.

Default mode is **fixtures** (`USE_LIVE_DATA=0`) so the app runs offline and never
requires a key:

- Fuel fixtures are **real EIA weekly readings**, captured 2026-11-23.
- Weather fixtures are **real Open-Meteo forecasts**, captured 2026-12-11 —
  Concord in `fixtures/weather.json`, eleven more towns in
  `fixtures/weather-towns.json`.
- Stock fixtures are **synthetic sample data**, clearly labeled in the UI and
  regenerable offline with `scripts/gen_stock_fixture.py`.

## Free vs. paid

| Track | Free option | Granularity | Paid upgrade |
| --- | --- | --- | --- |
| Gasoline (pump) | EIA API v2 | New England weekly | OPIS (station level) |
| Diesel | EIA API v2 | New England weekly | OPIS |
| Weather | Open-Meteo | 12 NH towns · 7-day forecast | OpenWeather |
| Stocks | Twelve Data Basic (local capture) | Daily, 20 symbols | Display-licensed provider: Polygon, Alpaca, Finnhub paid |
| Electricity (deferred) | EIA monthly state retail; ISO-NE | NH monthly / regional hourly | Utility rate APIs |
| Heating oil (deferred) | EIA SHOPP | NH weekly, Oct–Mar | OPIS / Platts |
| Propane (deferred) | EIA SHOPP | NH weekly, Oct–Mar | Platts |
| Natural gas (deferred) | EIA | NH monthly + Henry Hub spot | Platts / ICE |

## EIA (gasoline, diesel)

- Dataset: `petroleum/pri/gnd` (Gasoline and Diesel Retail Prices).
- Endpoint: `https://api.eia.gov/v2/petroleum/pri/gnd/data/`
- Series used:
  - Gasoline, New England: `EMM_EPMR_PTE_R1X_DPG`
  - Diesel, New England: `EMD_EPD2D_PTE_R1X_DPG`
- Free key: https://www.eia.gov/opendata/register.php
- Public-domain U.S. government data; attribution appreciated.

Example request:

```
https://api.eia.gov/v2/petroleum/pri/gnd/data/?api_key=KEY
  &frequency=weekly
  &data[0]=value
  &facets[series][]=EMM_EPMR_PTE_R1X_DPG
  &sort[0][column]=period
  &sort[0][direction]=desc
  &length=60
```

Note: there is **no free NH state-level daily pump price**. EIA's weekly series
stops at the New England subregion. A station- or state-level daily feed would
require scraping AAA (against their ToS) or a paid provider — not used here.

## Open-Meteo (weather)

- Forecast: `https://api.open-meteo.com/v1/forecast`
- Six towns, selected with `/weather?town=<id>` (default Concord); coordinates
  come from `NH_TOWNS` in `lib/config.ts`:

  | id | town | latitude, longitude |
  | --- | --- | --- |
  | `concord` (default) | Concord, NH | 43.2081, -71.5376 |
  | `manchester` | Manchester, NH | 42.9956, -71.4548 |
  | `portsmouth` | Portsmouth, NH | 43.0718, -70.7626 |
  | `keene` | Keene, NH | 42.9337, -72.2787 |
  | `lebanon` | Lebanon, NH | 43.6362, -72.2531 |
  | `berlin` | Berlin, NH | 44.4687, -71.1843 |

- Params used per town: `current=temperature_2m,weather_code`,
  `daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max`,
  `temperature_unit=fahrenheit`, `timezone=America/New_York`,
  `forecast_days=7`.
- No key required. License: CC BY 4.0 — **attribution and a license link are
  shown in the footer**, with values rounded.
- Fixtures: every town has a committed fallback captured 2026-12-11
  (`weather.json` for Concord, `weather-towns.json` for the other eleven), so the
  default mode needs no key and works offline. In live mode each town is cached
  separately (`weather:<id>`, 1-hour TTL) and falls back to its own fixture if
  the fetch fails.

## Stocks (synthetic by default, optional local capture)

The committed fixture is a **20-symbol synthetic baseline** in size order
(largest first). `/stocks` shows the first 8; `/stocks/more` shows all 20, with
sector pills (`/stocks/more?sector=<category>`) over its 8 categories: Market,
Technology, Consumer, Energy, Financials, Automotive, Retail, Healthcare. The
canonical symbol list is `WATCHLIST` in `scripts/fetch_stocks.py` (capture) and
`scripts/gen_stock_fixture.py` (synthetic baseline). The fixture is labeled
"Sample data for demonstration — not live market quotes."

`python3 scripts/gen_stock_fixture.py` regenerates the committed baseline
offline from seeded random walks over hand-picked start prices — it never reads
provider data or touches the network, so the synthetic baseline stays auditable.

Live quotes are intentionally not wired up yet. Displaying a provider's quotes on
a public page is redistribution, and the obvious free options do not clearly
permit it:

- **Stooq** — free CSVs, but its terms forbid redistribution without consent.
- **Yahoo / Google** — scraping violates their ToS.
- **Finnhub / Alpha Vantage / Twelve Data free tiers** — personal, non-commercial
  use; check the license before serving them publicly.
- **Polygon / Alpaca / paid Finnhub** — appropriate when you are ready to license
  display rights.

If you add a licensed provider, fetch in `lib/sources/stocks.ts` and return the
existing `StocksSnapshot` shape.

`scripts/fetch_stocks.py` is an offline capture helper: it reads `TWELVE_API`
from the environment or `.env.local` (gitignored), paces one request every 8
seconds (free-tier limit is 8/minute), pulls 30 daily closes per symbol from
Twelve Data, and writes `fixtures/stocks.local.json` with the correct `source`
and `retrievedAt`. That file is gitignored, and `lib/sources/stocks.ts` prefers it
over the committed baseline, so a capture is never committed. Gitignore does not
stop a running server from serving a file that is present, so keep the capture
off public deployments. Pages render dynamically, so the next request picks it
up; no rebuild is needed.

**License limit:** Twelve Data's free Basic plan (800 requests/day, 8/min) is for
**internal, non-display use**; public website/app display requires a paid plan.
Use the capture locally (personal use) only. Do **not** deploy it to the public
demo — keep the synthetic fixture there, or license a provider that permits
public display. The app labels a capture "Delayed" and links Twelve Data in the
footer, but labelling does not grant display rights.

## Adding the deferred tracks later

All four deferred energy tracks are also EIA series, so `lib/sources/eia.ts` can
be extended without a new provider.
