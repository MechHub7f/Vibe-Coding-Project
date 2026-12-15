import { describe, expect, it } from "vitest";
import { NH_TOWNS, findTown } from "@/lib/config";

describe("findTown", () => {
  it("resolves a known town id to that town", () => {
    const town = findTown("hanover");

    expect(town.id).toBe("hanover");
    expect(town.name).toBe("Hanover, NH");
  });

  it("falls back to the first town for unknown, null, or undefined ids", () => {
    // Precondition: the fallback target is Concord, the first listed town.
    expect(NH_TOWNS[0].id).toBe("concord");

    expect(findTown("atlantis").id).toBe("concord");
    expect(findTown(null).id).toBe("concord");
    expect(findTown(undefined).id).toBe("concord");
  });
});
