import { describe, it, expect } from "vitest";
import stocksFixture from "@/fixtures/stocks.json";
import { isSampleSource, FEATURED_COUNT } from "@/lib/sources/stocks";
import { round } from "@/lib/format";
import type { StocksSnapshot } from "@/lib/types";

// Compile-time guarantee that the committed fixture matches StocksSnapshot.
const snapshot: StocksSnapshot = stocksFixture;

describe("isSampleSource", () => {
  it("is true for the committed sample source string", () => {
    expect(
      isSampleSource("Sample data (synthetic) — not live market quotes"),
    ).toBe(true);
  });

  it("matches 'synthetic' in any case", () => {
    expect(isSampleSource("SYNTHETIC quote feed")).toBe(true);
    expect(isSampleSource("Synthetic data")).toBe(true);
    expect(isSampleSource("contains synthetic word")).toBe(true);
  });

  it("is false for a real market-data source label", () => {
    expect(isSampleSource("Twelve Data — delayed daily closes")).toBe(false);
  });
});

describe("FEATURED_COUNT", () => {
  it("is 8", () => {
    expect(FEATURED_COUNT).toBe(8);
  });
});

describe("committed stocks fixture", () => {
  it("is a non-empty snapshot marked as sample data", () => {
    expect(snapshot.quotes.length).toBeGreaterThan(0);
    expect(typeof snapshot.source).toBe("string");
    // The baseline must never claim to be real market data.
    expect(isSampleSource(snapshot.source)).toBe(true);
  });

  for (const quote of snapshot.quotes) {
    describe(quote.symbol, () => {
      it("has string identity fields and finite numbers", () => {
        expect(typeof quote.symbol).toBe("string");
        expect(quote.symbol.length).toBeGreaterThan(0);
        expect(typeof quote.name).toBe("string");
        expect(quote.name.length).toBeGreaterThan(0);
        expect(typeof quote.category).toBe("string");
        expect(quote.category.length).toBeGreaterThan(0);
        expect(Number.isFinite(quote.price)).toBe(true);
        expect(Number.isFinite(quote.changePct)).toBe(true);
      });

      it("has exactly 30 strictly ascending ISO dates", () => {
        expect(quote.points).toHaveLength(30);
        for (const point of quote.points) {
          expect(point.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          expect(Number.isFinite(point.value)).toBe(true);
        }
        for (let i = 1; i < quote.points.length; i++) {
          expect(quote.points[i].date > quote.points[i - 1].date).toBe(true);
        }
      });

      it("price matches the last point and changePct matches the last step", () => {
        const last = quote.points[quote.points.length - 1];
        const prev = quote.points[quote.points.length - 2];
        expect(quote.price).toBe(last.value);
        expect(quote.changePct).toBe(
          round(((last.value - prev.value) / prev.value) * 100, 2),
        );
      });
    });
  }
});
