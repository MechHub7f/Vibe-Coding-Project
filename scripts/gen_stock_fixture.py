#!/usr/bin/env python3
"""Regenerate the committed synthetic stock fixture (fixtures/stocks.json).

Usage:
    python3 scripts/gen_stock_fixture.py

The baseline must stay synthetic: this script builds every price from a seeded
random walk over hand-picked starting prices. It never reads a provider capture
(`fixtures/stocks.local.json`) and never contacts the network, so the committed
fixture can be regenerated and audited offline.

For real delayed closes use scripts/fetch_stocks.py instead; that output is
gitignored and must not be committed.
"""

import json
import random
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "fixtures" / "stocks.json"

DAYS = 30  # sparkline length used by the app
END_DATE = date(2026, 11, 20)  # fixture snapshot date, a Friday

# (symbol, name, category, synthetic start price, daily volatility)
WATCHLIST = [
    ("SPY", "S&P 500 ETF", "Market", 680.00, 0.008),
    ("NVDA", "NVIDIA", "Technology", 122.50, 0.022),
    ("MSFT", "Microsoft", "Technology", 432.00, 0.012),
    ("AAPL", "Apple", "Technology", 331.00, 0.014),
    ("AMZN", "Amazon", "Consumer", 247.00, 0.016),
    ("GOOGL", "Alphabet", "Technology", 262.00, 0.015),
    ("META", "Meta Platforms", "Technology", 675.00, 0.018),
    ("XOM", "ExxonMobil", "Energy", 149.00, 0.014),
    ("BRK.B", "Berkshire Hathaway", "Financials", 552.00, 0.009),
    ("TSLA", "Tesla", "Automotive", 341.00, 0.028),
    ("JPM", "JPMorgan Chase", "Financials", 297.00, 0.012),
    ("WMT", "Walmart", "Retail", 121.00, 0.011),
    ("V", "Visa", "Financials", 415.00, 0.011),
    ("CVX", "Chevron", "Energy", 193.00, 0.014),
    ("XLE", "Energy Select Sector SPDR", "Energy ETF", 57.30, 0.013),
    ("UNH", "UnitedHealth Group", "Healthcare", 335.00, 0.014),
    ("COST", "Costco Wholesale", "Retail", 1032.00, 0.011),
    ("HD", "Home Depot", "Retail", 378.00, 0.012),
    ("PG", "Procter & Gamble", "Consumer", 165.00, 0.009),
    ("JNJ", "Johnson & Johnson", "Healthcare", 155.00, 0.010),
]


def weekday_dates(count: int, end: date) -> list[str]:
    """The `count` weekdays ending on `end`, oldest first."""
    days: list[str] = []
    cursor = end
    while len(days) < count:
        if cursor.weekday() < 5:
            days.append(cursor.isoformat())
        cursor -= timedelta(days=1)
    days.reverse()
    return days


def build_quotes(dates: list[str]) -> list[dict]:
    quotes = []
    for index, (symbol, name, category, start, vol) in enumerate(WATCHLIST):
        rng = random.Random(1000 + index)  # fixed seed: reproducible output
        price = start
        points = []
        for day in dates:
            price *= 1.0 + rng.gauss(0.0002, vol)
            points.append({"date": day, "value": round(price, 2)})

        last = points[-1]["value"]
        previous = points[-2]["value"]
        quotes.append(
            {
                "symbol": symbol,
                "name": name,
                "category": category,
                "price": last,
                "changePct": round((last - previous) / previous * 100, 2),
                "points": points,
            }
        )
    return quotes


def main() -> None:
    dates = weekday_dates(DAYS, END_DATE)
    payload = {
        "quotes": build_quotes(dates),
        "source": "Sample data (synthetic) — not live market quotes",
        "retrievedAt": f"{END_DATE.isoformat()}T21:00:00.000Z",
    }
    FIXTURE.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(payload['quotes'])} synthetic quotes to {FIXTURE}")


if __name__ == "__main__":
    main()
