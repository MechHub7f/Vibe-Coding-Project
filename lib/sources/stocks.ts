import { readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import type { SeriesPoint, StockQuote, StocksSnapshot } from "@/lib/types";
import stocksFixture from "@/fixtures/stocks.json";

/** Number of quotes shown on `/stocks`; the rest live on `/stocks/more`. */
export const FEATURED_COUNT = 8;

/**
 * Where a local capture is read from. `STOCKS_FIXTURE_PATH` overrides it so a
 * deployment is not tied to `process.cwd()`.
 */
const LOCAL_FIXTURE =
  process.env.STOCKS_FIXTURE_PATH ??
  path.join(process.cwd(), "fixtures", "stocks.local.json");

function isPoint(value: unknown): value is SeriesPoint {
  if (typeof value !== "object" || value === null) return false;
  const point = value as Partial<SeriesPoint>;
  return (
    typeof point.date === "string" &&
    typeof point.value === "number" &&
    Number.isFinite(point.value)
  );
}

function isQuote(value: unknown): value is StockQuote {
  if (typeof value !== "object" || value === null) return false;
  const quote = value as Partial<StockQuote>;
  return (
    typeof quote.symbol === "string" &&
    typeof quote.name === "string" &&
    typeof quote.category === "string" &&
    typeof quote.price === "number" &&
    Number.isFinite(quote.price) &&
    typeof quote.changePct === "number" &&
    Array.isArray(quote.points) &&
    quote.points.length > 1 &&
    quote.points.every(isPoint)
  );
}

/**
 * Rejects JSON of the wrong shape (e.g. `null`) before it can crash a page.
 * The optional `rank`/`featured` keys from older captures are ignored.
 */
function isSnapshot(value: unknown): value is StocksSnapshot {
  if (typeof value !== "object" || value === null) return false;
  const snapshot = value as Partial<StocksSnapshot>;
  return (
    typeof snapshot.source === "string" &&
    typeof snapshot.retrievedAt === "string" &&
    Array.isArray(snapshot.quotes) &&
    snapshot.quotes.length > 0 &&
    snapshot.quotes.every(isQuote)
  );
}

/**
 * Serves the committed synthetic fixture, or the gitignored local capture
 * written by `scripts/fetch_stocks.py` when one exists.
 *
 * The local file is never committed, and `STOCKS_FIXTURE_PATH` can point
 * somewhere outside the app tree entirely. The UI labels whichever source is
 * present via `isSampleSource`. See docs/data-sources.md.
 */
export const getStocksSnapshot = cache(async (): Promise<StocksSnapshot> => {
  let raw: string;
  try {
    raw = readFileSync(LOCAL_FIXTURE, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn("Could not read the local stock capture.", error);
    }
    return stocksFixture as StocksSnapshot;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isSnapshot(parsed)) {
      console.warn(`Ignoring malformed stock capture at ${LOCAL_FIXTURE}.`);
      return stocksFixture as StocksSnapshot;
    }
    return parsed;
  } catch (error) {
    console.warn(`Could not parse the local stock capture at ${LOCAL_FIXTURE}.`, error);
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
