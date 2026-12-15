import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

/**
 * Mutable per-test config. The `vi.doMock` factories below read it lazily when
 * the source module is dynamically imported, so changing it before the import
 * controls the fixture/live branch without touching `lib/config.ts`.
 */
const config = { useLive: false, apiKey: "" };

function stubBoundaries() {
  // Make the cache transparent so each call exercises the source logic.
  vi.doMock("@/lib/cache", () => ({
    cached: async (
      _key: string,
      _ttl: number,
      load: () => Promise<unknown>,
    ): Promise<unknown> => load(),
  }));
  vi.doMock("@/lib/config", () => ({
    DATA_TTL_MS: 60_000,
    EIA_API_KEY: config.apiKey,
    FUEL_UNIT: "USD/gal",
    REGION_LABEL: "New England",
    USE_LIVE_DATA: config.useLive,
  }));
}

beforeEach(() => {
  config.useLive = false;
  config.apiKey = "";
  vi.resetModules();
  stubBoundaries();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.doUnmock("@/lib/cache");
  vi.doUnmock("@/lib/config");
  vi.resetModules();
});

describe("getFuelSnapshot provenance", () => {
  it("marks fixture-mode data as sample data without hitting the network", async () => {
    config.useLive = false;
    config.apiKey = "";
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const { getFuelSnapshot } = await import("@/lib/sources/eia");
    const snapshot = await getFuelSnapshot();

    // Precondition: the fixture path really is offline.
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(snapshot.isSample).toBe(true);
    expect(snapshot.gasoline.points.length).toBeGreaterThan(0);
  });

  it("marks live data as not sample, sorted ascending with unusable values dropped", async () => {
    config.useLive = true;
    config.apiKey = "test-key";
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      const seriesId = url.searchParams.get("facets[series][]");
      const rows =
        seriesId === "EMM_EPMR_PTE_R1X_DPG"
          ? [
              { period: "2026-11-09", value: "3.200" },
              { period: "2026-11-23", value: null },
              { period: "2026-11-02", value: "3.100" },
              { period: "2026-11-16", value: "" },
              { period: "2026-11-30", value: "0" },
            ]
          : [
              { period: "2026-11-16", value: "4.000" },
              { period: "2026-11-02", value: "3.800" },
              { period: "2026-11-09", value: "3.900" },
            ];
      return {
        ok: true,
        status: 200,
        json: async () => ({ response: { data: rows } }),
      } as unknown as Response;
    });
    vi.stubGlobal("fetch", fetchMock);

    const { getFuelSnapshot } = await import("@/lib/sources/eia");
    const snapshot = await getFuelSnapshot();

    // Precondition: both series were requested.
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // The allow control for the fallback tests: success must not be marked sample.
    expect(snapshot.isSample).toBe(false);

    expect(snapshot.gasoline.points.map((point) => point.date)).toEqual([
      "2026-11-02",
      "2026-11-09",
    ]);
    expect(snapshot.gasoline.points.map((point) => point.value)).toEqual([
      3.1, 3.2,
    ]);
    expect(snapshot.diesel.points.map((point) => point.date)).toEqual([
      "2026-11-02",
      "2026-11-09",
      "2026-11-16",
    ]);

    for (const series of [snapshot.gasoline, snapshot.diesel]) {
      for (const point of series.points) {
        expect(Number.isFinite(point.value)).toBe(true);
        expect(point.value).toBeGreaterThan(0);
      }
    }
  });

  it("falls back to the sample fixture when the live fetch rejects", async () => {
    config.useLive = true;
    config.apiKey = "test-key";
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn(async () => {
      throw new Error("network down");
    });
    vi.stubGlobal("fetch", fetchMock);

    const { getFuelSnapshot } = await import("@/lib/sources/eia");
    const snapshot = await getFuelSnapshot();

    // Preconditions: the fault was injected and observed.
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalled();
    expect(snapshot.isSample).toBe(true);
  });

  it("falls back to the sample fixture when the live response is not ok", async () => {
    config.useLive = true;
    config.apiKey = "test-key";
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn(async () => {
      return {
        ok: false,
        status: 503,
        json: async () => ({}),
      } as unknown as Response;
    });
    vi.stubGlobal("fetch", fetchMock);

    const { getFuelSnapshot } = await import("@/lib/sources/eia");
    const snapshot = await getFuelSnapshot();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalled();
    expect(snapshot.isSample).toBe(true);
  });
});
