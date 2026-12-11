import { describe, it, expect } from "vitest";
import { predictFuel } from "@/lib/predict";
import type { FuelPrediction, FuelSeries } from "@/lib/types";

/** Builds a weekly FuelSeries (Mondays, ascending) from raw values. */
function makeSeries(values: number[]): FuelSeries {
  const start = Date.UTC(2025, 0, 6); // Monday
  return {
    id: "gasoline",
    label: "Regular gasoline",
    region: "New England",
    unit: "USD/gal",
    points: values.map((value, index) => ({
      date: new Date(start + index * 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10),
      value,
    })),
  };
}

/** [from, from+step, ..., count terms] */
function ramp(from: number, step: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => from + step * i);
}

const numericFields = (result: FuelPrediction): Array<[string, number]> => [
  ["current", result.current],
  ["changePct7d", result.changePct7d],
  ["avg4w", result.avg4w],
  ["vsAvg4wPct", result.vsAvg4wPct],
  ["trend7d", result.trend7d],
  ["trendPct7d", result.trendPct7d],
];

describe("predictFuel", () => {
  it("throws on an empty points array", () => {
    expect(() => predictFuel(makeSeries([]))).toThrow(/No price data/);
  });

  describe("verdict", () => {
    it('returns "good" when current is well below the 4-week average', () => {
      // 16 weeks falling 0.05/wk: last 4 avg = 3.075, current = 3.00 → -2.4%.
      const result = predictFuel(makeSeries(ramp(3.75, -0.05, 16)));
      expect(result.vsAvg4wPct).toBeLessThanOrEqual(-1.5);
      expect(result.verdict).toBe("good");
    });

    it('returns "wait" when current is well above the 4-week average', () => {
      const result = predictFuel(makeSeries(ramp(3.0, 0.05, 16)));
      expect(result.vsAvg4wPct).toBeGreaterThanOrEqual(1.5);
      expect(result.verdict).toBe("wait");
    });

    it('returns "neutral" when current is close to the 4-week average', () => {
      const result = predictFuel(makeSeries(Array(16).fill(3.2)));
      expect(Math.abs(result.vsAvg4wPct)).toBeLessThan(1.5);
      expect(result.verdict).toBe("neutral");
    });
  });

  it("changePct7d is positive for a rising series and negative for a falling one", () => {
    const rising = predictFuel(makeSeries(ramp(3.0, 0.05, 16)));
    const falling = predictFuel(makeSeries(ramp(3.75, -0.05, 16)));
    expect(rising.changePct7d).toBeGreaterThan(0);
    expect(falling.changePct7d).toBeLessThan(0);
  });

  describe("vsYearAgoPct", () => {
    it("is null when there are fewer than 53 points", () => {
      const result = predictFuel(makeSeries(ramp(3.0, 0.01, 52)));
      expect(result.vsYearAgoPct).toBeNull();
    });

    it("is a finite number when there are 53 or more points", () => {
      const result = predictFuel(makeSeries(ramp(3.0, 0.01, 53)));
      expect(result.vsYearAgoPct).not.toBeNull();
      expect(Number.isFinite(result.vsYearAgoPct!)).toBe(true);
    });
  });

  describe("confidence", () => {
    it('is "low" for a very short series', () => {
      const result = predictFuel(makeSeries(ramp(3.0, 0.02, 4)));
      expect(result.confidence).toBe("low");
    });

    it("is not low for a smoothly drifting series", () => {
      const result = predictFuel(makeSeries(ramp(3.0, 0.01, 16)));
      expect(result.confidence).not.toBe("low");
    });

    it('is "low" for a wildly erratic series', () => {
      const values = Array.from(
        { length: 16 },
        (_, i) => (i % 2 === 0 ? 3.0 : 4.0),
      );
      const result = predictFuel(makeSeries(values));
      expect(result.confidence).toBe("low");
    });
  });

  it("flat series: zero changes and every numeric field finite", () => {
    const result = predictFuel(makeSeries(Array(60).fill(3.5)));
    expect(result.changePct7d).toBe(0);
    expect(result.vsAvg4wPct).toBe(0);

    for (const [name, value] of numericFields(result)) {
      expect(Number.isFinite(value), `${name} should be finite`).toBe(true);
    }
    expect(result.vsYearAgoPct).not.toBeNull();
    expect(Number.isFinite(result.vsYearAgoPct!)).toBe(true);
  });

  it("a length-1 series does not throw and produces finite output", () => {
    const result = predictFuel(makeSeries([3.5]));
    for (const [name, value] of numericFields(result)) {
      expect(Number.isFinite(value), `${name} should be finite`).toBe(true);
    }
    expect(result.changePct7d).toBe(0);
    expect(result.vsAvg4wPct).toBe(0);
    expect(result.vsYearAgoPct).toBeNull();
  });

  it("headline and detail are non-empty strings", () => {
    const result = predictFuel(makeSeries(ramp(3.0, 0.05, 16)));
    expect(typeof result.headline).toBe("string");
    expect(result.headline.length).toBeGreaterThan(0);
    expect(typeof result.detail).toBe("string");
    expect(result.detail.length).toBeGreaterThan(0);
  });

  it("current equals the last point value rounded to 3 decimals", () => {
    const values = [3.1004, 3.123456789];
    const result = predictFuel(makeSeries(values));
    const expected = Math.round(values[values.length - 1] * 1000) / 1000;
    expect(result.current).toBe(expected);
  });
});
