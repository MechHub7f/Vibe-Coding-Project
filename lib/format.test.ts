import { describe, it, expect } from "vitest";
import { usd, pct, shortDate, weekday, round, earliestDate } from "@/lib/format";

describe("usd", () => {
  it("formats with 2 decimals by default", () => {
    expect(usd(3.9)).toBe("$3.90");
  });

  it("honours an explicit digit count and groups thousands", () => {
    expect(usd(1234.5, 0)).toBe("$1,235");
  });

  it("formats negative values with a leading minus", () => {
    expect(usd(-1.5)).toBe("-$1.50");
  });
});

describe("pct", () => {
  it("signs positive values and uses 1 decimal by default", () => {
    expect(pct(0.5)).toBe("+0.5%");
  });

  it("omits the plus sign for negatives and honours digits", () => {
    expect(pct(-1.25, 2)).toBe("-1.25%");
  });

  it("treats zero as positive", () => {
    expect(pct(0)).toBe("+0.0%");
  });
});

describe("shortDate / weekday", () => {
  it("renders an ISO date as a short month and day", () => {
    expect(shortDate("2026-11-20")).toBe("Nov 20");
  });

  it("renders the weekday short name (2026-11-20 is a Friday)", () => {
    expect(weekday("2026-11-20")).toBe("Fri");
  });
});

describe("round", () => {
  it("rounds half up at 2 decimals by default", () => {
    expect(round(2.345)).toBe(2.35);
    expect(round(2.345, 3)).toBe(2.345);
  });

  it("round(-0.005, 2) yields negative zero (Math.round half-up on negatives)", () => {
    const result = round(-0.005, 2);
    expect(Object.is(result, -0)).toBe(true);
    // It still compares equal to zero numerically (-0 + 0 → +0).
    expect(result + 0).toBe(0);
  });

  it("1.005 rounds down because 1.005 is stored as 1.004999… in binary", () => {
    expect(round(1.005, 2)).toBe(1);
  });
});

describe("earliestDate", () => {
  it("picks the earliest ISO date regardless of input order", () => {
    expect(
      earliestDate(["2026-11-20", "2026-01-05", "2026-06-01"], "fallback"),
    ).toBe("2026-01-05");
  });

  it("ignores undefined and empty entries", () => {
    expect(earliestDate([undefined, "", "2026-03-03"], "fallback")).toBe(
      "2026-03-03",
    );
  });

  it("falls back when no dates are present", () => {
    expect(earliestDate([undefined, ""], "fallback")).toBe("fallback");
    expect(earliestDate([], "fallback")).toBe("fallback");
  });
});
