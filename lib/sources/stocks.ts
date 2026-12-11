import { readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import type { StocksSnapshot } from "@/lib/types";
import stocksFixture from "@/fixtures/stocks.json";

/** Number of quotes shown on `/stocks`; the rest live on `/stocks/more`. */
export const FEATURED_COUNT = 8;

const LOCAL_FIXTURE = path.join(
  process.cwd(),
  "fixtures",
  "stocks.local.json",
);

/**
 * Serves the committed synthetic fixture, or the gitignored local capture
 * written by `scripts/fetch_stocks.py` when one exists.
 *
 * The local file never leaves the machine, so a live capture cannot be
 * committed or deployed. The UI labels whichever source is present via
 * `isSampleSource`. See docs/data-sources.md.
 */
export const getStocksSnapshot = cache(async (): Promise<StocksSnapshot> => {
  try {
    return JSON.parse(
      readFileSync(LOCAL_FIXTURE, "utf8"),
    ) as StocksSnapshot;
  } catch {
    return stocksFixture as StocksSnapshot;
  }
});

/**
 * True when the snapshot is the committed synthetic sample rather than a real
 * capture from `scripts/fetch_stocks.py`. Used to keep labels truthful.
 */
export function isSampleSource(source: string): boolean {
  return /sample|synthetic/i.test(source ?? "");
}
