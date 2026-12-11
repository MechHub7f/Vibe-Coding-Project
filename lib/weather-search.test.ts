import { describe, expect, it } from "vitest";
import { NH_TOWNS, findTown } from "@/lib/config";
import {
  filterNhPlaces,
  matchTowns,
  parseWeatherParams,
} from "@/lib/weather-search";

const NH_CONCORD = {
  name: "Concord",
  admin1: "New Hampshire",
  country_code: "US",
  latitude: 43.20814,
  longitude: -71.53757,
};

const NC_CONCORD = {
  name: "Concord",
  admin1: "North Carolina",
  country_code: "US",
  latitude: 35.40888,
  longitude: -80.58158,
};

const GB_DURHAM = {
  name: "Durham",
  admin1: "England",
  country_code: "GB",
  latitude: 54.77676,
  longitude: -1.57566,
};

describe("filterNhPlaces", () => {
  it("keeps only US entries in New Hampshire", () => {
    const result = filterNhPlaces([NH_CONCORD, NC_CONCORD, GB_DURHAM]);
    expect(result).toEqual([
      {
        name: "Concord",
        region: "New Hampshire",
        latitude: 43.20814,
        longitude: -71.53757,
      },
    ]);
  });

  it("drops entries with missing or non-finite coordinates", () => {
    const result = filterNhPlaces([
      { ...NH_CONCORD, latitude: "43.2" },
      { ...NH_CONCORD, latitude: Number.NaN },
      { ...NH_CONCORD, name: "" },
      { ...NH_CONCORD, admin1: undefined },
      { ...NH_CONCORD, country_code: undefined },
    ]);
    expect(result).toEqual([]);
  });

  it("returns an empty list for non-array input", () => {
    expect(filterNhPlaces(undefined)).toEqual([]);
    expect(filterNhPlaces(null)).toEqual([]);
    expect(filterNhPlaces({ results: [NH_CONCORD] })).toEqual([]);
  });
});

describe("matchTowns", () => {
  it("returns every curated town for an empty query", () => {
    expect(matchTowns("")).toHaveLength(NH_TOWNS.length);
    expect(matchTowns("   ")).toHaveLength(NH_TOWNS.length);
  });

  it("matches town names case-insensitively", () => {
    const ids = matchTowns("PORTS").map((town) => town.id);
    expect(ids).toEqual(["portsmouth"]);
  });

  it("matches by region", () => {
    const ids = matchTowns("seacoast").map((town) => town.id);
    expect(ids).toContain("portsmouth");
    expect(ids).toContain("dover");
    expect(ids).toContain("durham");
  });

  it("returns an empty list when nothing matches", () => {
    expect(matchTowns("zzzz")).toEqual([]);
  });
});

describe("parseWeatherParams", () => {
  it("reads a curated town id", () => {
    expect(parseWeatherParams({ town: "berlin" })).toEqual({
      townId: "berlin",
      coords: null,
    });
  });

  it("falls back to no town when the id is absent", () => {
    expect(parseWeatherParams({})).toEqual({ townId: null, coords: null });
  });

  it("reads valid coordinates with a label", () => {
    const result = parseWeatherParams({
      lat: "43.137",
      lon: "-70.9292",
      label: "Durham, NH",
    });
    expect(result.townId).toBeNull();
    expect(result.coords).toEqual({
      latitude: 43.137,
      longitude: -70.9292,
      label: "Durham, NH",
    });
  });

  it("rejects malformed or out-of-range coordinates", () => {
    expect(parseWeatherParams({ lat: "abc", lon: "-70" }).coords).toBeNull();
    expect(parseWeatherParams({ lat: "NaN", lon: "NaN" }).coords).toBeNull();
    expect(parseWeatherParams({ lat: "91", lon: "-70" }).coords).toBeNull();
    expect(parseWeatherParams({ lat: "43", lon: "-181" }).coords).toBeNull();
    expect(parseWeatherParams({ lat: "43" }).coords).toBeNull();
    // Bad coordinates still leave the town id usable.
    expect(parseWeatherParams({ town: "keene", lat: "x", lon: "y" })).toEqual({
      townId: "keene",
      coords: null,
    });
  });

  it("truncates and defaults a missing label", () => {
    const long = "A".repeat(200);
    const withLabel = parseWeatherParams({ lat: "43", lon: "-71", label: long });
    expect(withLabel.coords?.label).toHaveLength(60);

    const blank = parseWeatherParams({ lat: "43", lon: "-71", label: "   " });
    expect(blank.coords?.label).toBe("Custom location");
  });
});

describe("findTown", () => {
  it("returns Concord for unknown or missing ids", () => {
    expect(findTown("nowhere").id).toBe("concord");
    expect(findTown(undefined).id).toBe("concord");
    expect(findTown(null).id).toBe("concord");
  });
});
