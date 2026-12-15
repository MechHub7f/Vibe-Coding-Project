import { describe, it, expect } from "vitest";
import { fuelToCsv } from "@/lib/export";
import type {
  FuelId,
  FuelSeries,
  FuelSnapshot,
  SeriesPoint,
} from "@/lib/types";

function makeSeries(id: FuelId, points: SeriesPoint[]): FuelSeries {
  return {
    id,
    label: id === "gasoline" ? "Regular gasoline" : "On-highway diesel",
    region: "New England",
    unit: "USD/gal",
    points,
  };
}

/**
 * Hand-built snapshots. `isSample` is part of the new provenance contract, so
 * the local input type allows it even before it lands on `FuelSnapshot`.
 */
type SnapshotInput = Partial<FuelSnapshot> & { isSample?: boolean };

function makeSnapshot(overrides: SnapshotInput = {}): FuelSnapshot {
  return {
    gasoline: makeSeries("gasoline", []),
    diesel: makeSeries("diesel", []),
    source: "Test Source",
    retrievedAt: "2026-11-20T12:34:56.000Z",
    ...overrides,
  } as FuelSnapshot;
}

describe("fuelToCsv", () => {
  it("merges both series into tidy rows sorted by date, then product id", () => {
    const snapshot = makeSnapshot({
      gasoline: makeSeries("gasoline", [
        { date: "2026-11-16", value: 3.2 },
        { date: "2026-11-09", value: 3.1 },
      ]),
      diesel: makeSeries("diesel", [
        { date: "2026-11-09", value: 4 },
        { date: "2026-11-02", value: 3.9 },
      ]),
    });

    expect(fuelToCsv(snapshot)).toBe(
      [
        "# Test Source",
        "# retrieved: 2026-11-20T12:34:56.000Z",
        "# sample-data: no",
        "date,product,price",
        "2026-11-02,diesel,3.900",
        "2026-11-09,diesel,4.000",
        "2026-11-09,gasoline,3.100",
        "2026-11-16,gasoline,3.200",
      ].join("\n") + "\n",
    );
  });

  it("writes '# sample-data: yes' when isSample is true", () => {
    const csv = fuelToCsv(makeSnapshot({ isSample: true }));
    expect(csv).toContain("# sample-data: yes\n");
    expect(csv).not.toContain("# sample-data: no");
  });

  it("writes '# sample-data: no' when isSample is false", () => {
    const csv = fuelToCsv(makeSnapshot({ isSample: false }));
    expect(csv).toContain("# sample-data: no\n");
    expect(csv).not.toContain("# sample-data: yes");
  });

  it("writes '# sample-data: no' when isSample is omitted", () => {
    const csv = fuelToCsv(makeSnapshot());
    expect(csv).toContain("# sample-data: no\n");
    expect(csv).not.toContain("# sample-data: yes");
  });

  it("formats each price with exactly three decimals", () => {
    const snapshot = makeSnapshot({
      gasoline: makeSeries("gasoline", [
        { date: "2026-11-02", value: 3.2 },
        { date: "2026-11-09", value: 4.1567 },
        { date: "2026-11-16", value: 2 },
      ]),
    });

    const rows = fuelToCsv(snapshot).split("\n");
    expect(rows).toContain("2026-11-02,gasoline,3.200");
    expect(rows).toContain("2026-11-09,gasoline,4.157");
    expect(rows).toContain("2026-11-16,gasoline,2.000");
  });

  it("emits only metadata and the header, with a trailing newline, when series are empty", () => {
    expect(fuelToCsv(makeSnapshot())).toBe(
      [
        "# Test Source",
        "# retrieved: 2026-11-20T12:34:56.000Z",
        "# sample-data: no",
        "date,product,price",
      ].join("\n") + "\n",
    );
  });
});
