import type { StocksSnapshot } from "@/lib/types";
import stocksFixture from "@/fixtures/stocks.json";

/**
 * Serves the committed fixture, synthetic by default.
 *
 * `scripts/fetch_stocks.py` can rewrite the fixture with delayed daily closes
 * from Twelve Data (personal/non-commercial use). The UI labels whichever kind
 * is present via `isSampleSource`. See docs/data-sources.md.
 */
export async function getStocksSnapshot(): Promise<StocksSnapshot> {
  return stocksFixture as StocksSnapshot;
}

/**
 * True when the snapshot is the committed synthetic sample rather than a real
 * capture from `scripts/fetch_stocks.py`. Used to keep labels truthful.
 */
export function isSampleSource(source: string): boolean {
  return /sample|synthetic/i.test(source ?? "");
}
