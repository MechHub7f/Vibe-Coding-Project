export const APP_NAME = "NH Fuel & Markets";

export const REGION_LABEL = "New England";
export const FUEL_UNIT = "USD/gal";

/** How long a cached API response is considered fresh. */
export const DATA_TTL_MS = 60 * 60 * 1000;

/**
 * When false (the default), the app serves committed fixtures from `fixtures/`.
 * Set `USE_LIVE_DATA=1` plus a valid `EIA_API_KEY` to hit the real APIs.
 */
export const USE_LIVE_DATA = process.env.USE_LIVE_DATA === "1";

export const EIA_API_KEY = process.env.EIA_API_KEY ?? "";

/** A New Hampshire town the weather page can show. Ordered: default first. */
export const NH_TOWNS = [
  {
    id: "concord",
    name: "Concord, NH",
    shortLabel: "Concord",
    latitude: 43.2081,
    longitude: -71.5376,
    region: "Merrimack Valley",
  },
  {
    id: "manchester",
    name: "Manchester, NH",
    shortLabel: "Manchester",
    latitude: 42.9956,
    longitude: -71.4548,
    region: "Southern NH",
  },
  {
    id: "nashua",
    name: "Nashua, NH",
    shortLabel: "Nashua",
    latitude: 42.7651,
    longitude: -71.4675,
    region: "Southern NH",
  },
  {
    id: "portsmouth",
    name: "Portsmouth, NH",
    shortLabel: "Portsmouth",
    latitude: 43.0718,
    longitude: -70.7626,
    region: "Seacoast",
  },
  {
    id: "dover",
    name: "Dover, NH",
    shortLabel: "Dover",
    latitude: 43.1979,
    longitude: -70.8767,
    region: "Seacoast",
  },
  {
    id: "durham",
    name: "Durham, NH",
    shortLabel: "Durham",
    latitude: 43.137,
    longitude: -70.9292,
    region: "Seacoast",
  },
  {
    id: "keene",
    name: "Keene, NH",
    shortLabel: "Keene",
    latitude: 42.9337,
    longitude: -72.2787,
    region: "Monadnock",
  },
  {
    id: "lebanon",
    name: "Lebanon, NH",
    shortLabel: "Lebanon",
    latitude: 43.6362,
    longitude: -72.2531,
    region: "Upper Valley",
  },
  {
    id: "hanover",
    name: "Hanover, NH",
    shortLabel: "Hanover",
    latitude: 43.7023,
    longitude: -72.2873,
    region: "Upper Valley",
  },
  {
    id: "laconia",
    name: "Laconia, NH",
    shortLabel: "Laconia",
    latitude: 43.5278,
    longitude: -71.3626,
    region: "Lakes Region",
  },
  {
    id: "plymouth",
    name: "Plymouth, NH",
    shortLabel: "Plymouth",
    latitude: 43.7553,
    longitude: -71.6879,
    region: "White Mountains",
  },
  {
    id: "berlin",
    name: "Berlin, NH",
    shortLabel: "Berlin",
    latitude: 44.4687,
    longitude: -71.1843,
    region: "North Country",
  },
] as const;

export type TownId = (typeof NH_TOWNS)[number]["id"];

export const DEFAULT_TOWN_ID: TownId = "concord";

/** Resolve a town id, falling back to the default town for unknown ids. */
export function findTown(id?: string | null): (typeof NH_TOWNS)[number] {
  const match = NH_TOWNS.find((town) => town.id === id);
  return match ?? NH_TOWNS[0];
}
