#!/usr/bin/env python3
"""Capture daily stock closes into fixtures/stocks.local.json from Twelve Data.

Usage:
    python3 scripts/fetch_stocks.py

The API key is read from the TWELVE_API environment variable, falling back to
.env.local (which is gitignored). Never commit the key.

The capture is written to a gitignored file that `lib/sources/stocks.ts` prefers
over the committed synthetic fixture, so real quotes can run locally without
being published. Twelve Data's free Basic plan is for internal, non-display use,
so do not serve this capture on a public site.

Twelve Data free tier: 800 requests/day (8/min). This script makes one request
per symbol, paced to stay inside the rate limit.
"""

import json
import math
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "fixtures" / "stocks.local.json"
API_URL = "https://api.twelvedata.com/time_series"

DAYS = 30  # sparkline length used by the app
PACE_SECONDS = 8  # free tier allows 8 requests/minute

# Largest companies first. The first eight form the main stocks page; the rest
# appear on /stocks/more. Order is the ranking, so no rank field is stored.
WATCHLIST = [
    ("SPY", "S&P 500 ETF", "Market"),
    ("NVDA", "NVIDIA", "Technology"),
    ("MSFT", "Microsoft", "Technology"),
    ("AAPL", "Apple", "Technology"),
    ("AMZN", "Amazon", "Consumer"),
    ("GOOGL", "Alphabet", "Technology"),
    ("META", "Meta Platforms", "Technology"),
    ("XOM", "ExxonMobil", "Energy"),
    ("BRK.B", "Berkshire Hathaway", "Financials"),
    ("TSLA", "Tesla", "Automotive"),
    ("JPM", "JPMorgan Chase", "Financials"),
    ("WMT", "Walmart", "Retail"),
    ("V", "Visa", "Financials"),
    ("CVX", "Chevron", "Energy"),
    ("XLE", "Energy Select Sector SPDR", "Energy ETF"),
    ("UNH", "UnitedHealth Group", "Healthcare"),
    ("COST", "Costco Wholesale", "Retail"),
    ("HD", "Home Depot", "Retail"),
    ("PG", "Procter & Gamble", "Consumer"),
    ("JNJ", "Johnson & Johnson", "Healthcare"),
]

SOURCE = "Twelve Data — delayed daily closes"


def load_key() -> str:
    """TWELVE_API from the environment, then from the gitignored .env.local."""
    key = os.getenv("TWELVE_API", "").strip()
    if key:
        return key

    env_file = ROOT / ".env.local"
    if env_file.is_file():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            name, _, value = line.partition("=")
            if name.strip().removeprefix("export ").strip() == "TWELVE_API":
                key = value.strip().strip("\"'")
                if key:
                    return key

    raise SystemExit(
        "Error: TWELVE_API is not set.\n"
        "Add `TWELVE_API=your_key` to .env.local (gitignored) or export it."
    )


def get_json(url: str) -> dict:
    """GET JSON, waiting out the occasional free-tier 429."""
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=20) as resp:
                data = json.load(resp)
        except urllib.error.HTTPError as exc:
            if exc.code != 429:
                raise
            data = None
        # Twelve Data can also report the limit in the JSON body.
        if data is not None and str(data.get("code")) != "429":
            return data
        if attempt < 2:
            print("Rate limited; waiting 30s...", flush=True)
            time.sleep(30)
    raise RuntimeError("Twelve Data rate limit; rerun the capture later")


def fetch_series(symbol: str, key: str) -> tuple[float, float, list[dict]]:
    """Return (price, changePct, points) for one symbol."""
    url = (
        f"{API_URL}?symbol={symbol}&interval=1day&outputsize={DAYS}"
        f"&order=asc&apikey={key}"
    )
    data = get_json(url)

    if data.get("status") == "error":
        raise RuntimeError(f"{symbol}: {data.get('message', 'API error')}")

    values = (data.get("values") or [])[-DAYS:]
    if len(values) < DAYS:
        raise RuntimeError(
            f"{symbol}: expected {DAYS} daily closes, got {len(values)}; "
            "fixture left untouched"
        )

    try:
        points = [
            {"date": row["datetime"], "value": round(float(row["close"]), 2)}
            for row in values
        ]
    except (KeyError, TypeError, ValueError):
        raise RuntimeError(f"{symbol}: malformed row in API response") from None

    if not all(math.isfinite(point["value"]) for point in points):
        raise RuntimeError(f"{symbol}: non-finite close in API response")

    price = points[-1]["value"]
    previous = points[-2]["value"]
    if previous <= 0:
        raise RuntimeError(f"{symbol}: previous close is not positive")
    change_pct = round((price - previous) / previous * 100, 2)
    return price, change_pct, points


def write_fixture(payload: dict) -> None:
    """Write atomically so a crash cannot leave truncated JSON behind."""
    tmp = FIXTURE.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, FIXTURE)


def main() -> None:
    key = load_key()

    try:
        quotes = []
        for index, (symbol, name, category) in enumerate(WATCHLIST):
            print(f"Fetching {index + 1}. {symbol}...", flush=True)
            price, change_pct, points = fetch_series(symbol, key)
            quotes.append(
                {
                    "symbol": symbol,
                    "name": name,
                    "category": category,
                    "price": price,
                    "changePct": change_pct,
                    "points": points,
                }
            )
            if index < len(WATCHLIST) - 1:
                time.sleep(PACE_SECONDS)

        write_fixture(
            {
                "quotes": quotes,
                "source": SOURCE,
                "retrievedAt": datetime.now(timezone.utc)
                .isoformat(timespec="milliseconds")
                .replace("+00:00", "Z"),
            }
        )
    except (OSError, ValueError, RuntimeError) as exc:
        # Never echo the API key that may appear in a request URL.
        sys.exit("Error: " + str(exc).replace(key, "[redacted]"))

    print(f"Wrote {len(quotes)} quotes to {FIXTURE.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
