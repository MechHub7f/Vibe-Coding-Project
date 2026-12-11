#!/usr/bin/env python3
"""Capture daily stock closes into fixtures/stocks.json from Twelve Data.

Usage:
    python3 scripts/fetch_stocks.py

The API key is read from the TWELVE_API environment variable, falling back to
.env.local (which is gitignored). Never commit the key.

Twelve Data free Basic plan: 800 requests/day, 8 requests/minute, and it is for
internal non-display use. This script paces requests to stay inside the rate
limit, but a capture must not be deployed to the public demo.
"""

import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "fixtures" / "stocks.json"
API_URL = "https://api.twelvedata.com/time_series"

DAYS = 30  # sparkline length used by the app
PACE_SECONDS = 8  # free tier allows 8 requests/minute

# Largest companies first, plus two market benchmarks. `featured` entries make
# up the main stocks page; the rest appear on /stocks/more.
WATCHLIST = [
    (1, "SPY", "S&P 500 ETF", "Market", True),
    (2, "NVDA", "NVIDIA", "Technology", True),
    (3, "MSFT", "Microsoft", "Technology", True),
    (4, "AAPL", "Apple", "Technology", True),
    (5, "AMZN", "Amazon", "Consumer", True),
    (6, "GOOGL", "Alphabet", "Technology", True),
    (7, "META", "Meta Platforms", "Technology", True),
    (8, "XOM", "ExxonMobil", "Energy", True),
    (9, "BRK.B", "Berkshire Hathaway", "Financials", False),
    (10, "TSLA", "Tesla", "Automotive", False),
    (11, "JPM", "JPMorgan Chase", "Financials", False),
    (12, "WMT", "Walmart", "Retail", False),
    (13, "V", "Visa", "Financials", False),
    (14, "CVX", "Chevron", "Energy", False),
    (15, "XLE", "Energy Select Sector SPDR", "Energy ETF", False),
    (16, "UNH", "UnitedHealth Group", "Healthcare", False),
    (17, "COST", "Costco Wholesale", "Retail", False),
    (18, "HD", "Home Depot", "Retail", False),
    (19, "PG", "Procter & Gamble", "Consumer", False),
    (20, "JNJ", "Johnson & Johnson", "Healthcare", False),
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
            if name.strip() == "TWELVE_API":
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
                return json.load(resp)
        except urllib.error.HTTPError as exc:
            if exc.code == 429 and attempt < 2:
                print("Rate limited; waiting 30s...", flush=True)
                time.sleep(30)
                continue
            raise
    raise RuntimeError("unreachable")


def fetch_series(symbol: str, key: str) -> tuple[float, float, list[dict]]:
    """Return (price, changePct, points) for one symbol."""
    url = (
        f"{API_URL}?symbol={urllib.parse.quote(symbol)}"
        f"&interval=1day&outputsize={DAYS}&order=asc&apikey={key}"
    )
    data = get_json(url)

    if data.get("status") == "error":
        raise RuntimeError(f"{symbol}: {data.get('message', 'API error')}")

    values = data.get("values") or []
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

    price = points[-1]["value"]
    previous = points[-2]["value"]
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
        for index, (rank, symbol, name, category, featured) in enumerate(WATCHLIST):
            print(f"Fetching {rank}. {symbol}...", flush=True)
            price, change_pct, points = fetch_series(symbol, key)
            quotes.append(
                {
                    "symbol": symbol,
                    "name": name,
                    "price": price,
                    "changePct": change_pct,
                    "points": points,
                    "rank": rank,
                    "category": category,
                    "featured": featured,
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
    except (urllib.error.URLError, RuntimeError) as exc:
        # Never echo the API key that may appear in a request URL.
        sys.exit("Error: " + str(exc).replace(key, "[redacted]"))

    print(f"Wrote {len(quotes)} quotes to {FIXTURE.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
