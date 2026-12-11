#!/usr/bin/env python3
"""Capture daily stock closes into fixtures/stocks.json from Twelve Data.

Usage:
    python3 scripts/fetch_stocks.py

The API key is read from the TWELVE_API environment variable, falling back to
.env.local (which is gitignored). Never commit the key.

Twelve Data free tier: 800 requests/day (8/min). This script makes one request
per symbol, so the default four-symbol list uses four requests.
"""

import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "fixtures" / "stocks.json"
API_URL = "https://api.twelvedata.com/time_series"

DAYS = 30  # sparkline length used by the app

# Curated watchlist: fuel/market related tickers.
WATCHLIST = [
    ("SPY", "S&P 500 ETF"),
    ("XOM", "ExxonMobil"),
    ("CVX", "Chevron"),
    ("XLE", "Energy Select Sector SPDR"),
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


def fetch_series(symbol: str, key: str) -> tuple[float, float, list[dict]]:
    """Return (price, changePct, points) for one symbol."""
    url = (
        f"{API_URL}?symbol={symbol}&interval=1day&outputsize={DAYS}"
        f"&order=asc&apikey={key}"
    )

    with urllib.request.urlopen(url, timeout=15) as resp:
        data = json.load(resp)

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
        for symbol, name in WATCHLIST:
            print(f"Fetching {symbol}...", flush=True)
            price, change_pct, points = fetch_series(symbol, key)
            quotes.append(
                {
                    "symbol": symbol,
                    "name": name,
                    "price": price,
                    "changePct": change_pct,
                    "points": points,
                }
            )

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
