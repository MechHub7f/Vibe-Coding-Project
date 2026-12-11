import { NH_TOWNS } from "@/lib/config";

/** One place returned by the geocoding route. */
export type GeoPlace = {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
};

type RawPlace = {
  name?: unknown;
  admin1?: unknown;
  country_code?: unknown;
  latitude?: unknown;
  longitude?: unknown;
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Keeps only places inside New Hampshire. Open-Meteo returns every "Concord"
 * on earth (California, Michigan, …), so the state filter is what makes a
 * search for a town name safe to show on a New-Hampshire-only app.
 */
export function filterNhPlaces(raw: unknown): GeoPlace[] {
  if (!Array.isArray(raw)) return [];

  const places: GeoPlace[] = [];
  for (const entry of raw as RawPlace[]) {
    if (typeof entry.name !== "string" || entry.name.trim() === "") continue;
    if (entry.country_code !== "US") continue;
    if (entry.admin1 !== "New Hampshire") continue;
    if (!isFiniteNumber(entry.latitude) || !isFiniteNumber(entry.longitude)) {
      continue;
    }

    places.push({
      name: entry.name,
      region: entry.admin1,
      latitude: entry.latitude,
      longitude: entry.longitude,
    });
  }
  return places;
}

export type Town = (typeof NH_TOWNS)[number];

/** Curated towns whose name or region matches the query, default first. */
export function matchTowns(query: string): Town[] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return [...NH_TOWNS];
  return NH_TOWNS.filter(
    (town) =>
      town.name.toLowerCase().includes(needle) ||
      town.shortLabel.toLowerCase().includes(needle) ||
      town.region.toLowerCase().includes(needle),
  );
}

/** Response shape of GET /api/geocode. */
export type GeocodeResponse = {
  places: GeoPlace[];
  /** True when the upstream lookup failed; fall back to curated towns. */
  offline: boolean;
};

export type WeatherParams = {
  /** A curated town id, or null when the query carries coordinates instead. */
  townId: string | null;
  coords: { latitude: number; longitude: number; label: string } | null;
};

/**
 * Reads `/weather?…` into either a curated town or a geocoded coordinate
 * pair. Malformed coordinates are dropped so a hand-edited URL can never
 * render NaN temperatures.
 */
export function parseWeatherParams(params: {
  town?: string;
  lat?: string;
  lon?: string;
  label?: string;
}): WeatherParams {
  const latitude = Number(params.lat);
  const longitude = Number(params.lon);

  if (
    params.lat !== undefined &&
    params.lon !== undefined &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  ) {
    const label =
      typeof params.label === "string" && params.label.trim() !== ""
        ? params.label.trim().slice(0, 60)
        : "Custom location";
    return { townId: null, coords: { latitude, longitude, label } };
  }

  return { townId: params.town ?? null, coords: null };
}
