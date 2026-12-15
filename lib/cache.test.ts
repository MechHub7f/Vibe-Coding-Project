import { afterEach, describe, expect, it, vi } from "vitest";
import { cached } from "@/lib/cache";

// The module-level store persists for the whole file, so every test uses its
// own key and never relies on another test's leftovers.

afterEach(() => {
  vi.restoreAllMocks();
});

describe("cached", () => {
  it("returns the cached value on a second call and runs the loader once", async () => {
    const load = vi.fn(async () => 42);

    await expect(cached("hit-key", 60_000, load)).resolves.toBe(42);
    await expect(cached("hit-key", 60_000, load)).resolves.toBe(42);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it("serves a hit before expiry and reloads once the ttl has passed", async () => {
    const now = 1_000_000;
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);
    const load = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce("first")
      .mockResolvedValueOnce("second");

    await expect(cached("expiry-key", 5_000, load)).resolves.toBe("first");
    expect(load).toHaveBeenCalledTimes(1);

    // One millisecond before expiry: still a hit.
    clock.mockReturnValue(now + 4_999);
    await expect(cached("expiry-key", 5_000, load)).resolves.toBe("first");
    expect(load).toHaveBeenCalledTimes(1);

    // At expiry: stale, so the loader runs again and the value is replaced.
    clock.mockReturnValue(now + 5_000);
    await expect(cached("expiry-key", 5_000, load)).resolves.toBe("second");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shares one in-flight load between concurrent cold-key callers", async () => {
    let release: (value: string) => void = () => {};
    const gate = new Promise<string>((resolve) => {
      release = resolve;
    });
    const load = vi.fn(() => gate);

    const first = cached("inflight-key", 60_000, load);
    const second = cached("inflight-key", 60_000, load);

    // Both callers arrived while the load was pending.
    expect(load).toHaveBeenCalledTimes(1);

    release("shared");

    await expect(first).resolves.toBe("shared");
    await expect(second).resolves.toBe("shared");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not cache a rejection, so the next call retries", async () => {
    const load = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("upstream down"))
      .mockResolvedValueOnce("recovered");

    await expect(cached("reject-key", 60_000, load)).rejects.toThrow(
      "upstream down",
    );

    // Control: the same machinery succeeds on the retry.
    await expect(cached("reject-key", 60_000, load)).resolves.toBe("recovered");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("keeps different keys in separate cache entries", async () => {
    const loadA = vi.fn(async () => "alpha");
    const loadB = vi.fn(async () => "beta");

    await expect(cached("isolation-a", 60_000, loadA)).resolves.toBe("alpha");
    await expect(cached("isolation-b", 60_000, loadB)).resolves.toBe("beta");

    expect(loadA).toHaveBeenCalledTimes(1);
    expect(loadB).toHaveBeenCalledTimes(1);
  });
});
