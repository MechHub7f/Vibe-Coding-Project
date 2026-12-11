import { filterNhPlaces, type GeocodeResponse } from "@/lib/weather-search";

const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";

/**
 * GET /api/geocode?q=durham — New-Hampshire-only town search.
 *
 * Open-Meteo's geocoding API needs no key. We filter to New Hampshire here
 * so the app never offers a place outside the state, and we fail soft:
 * a timeout or upstream error returns an empty list with `offline: true`
 * rather than a 500, so the search box can fall back to curated towns.
 */
export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return Response.json({ places: [], offline: false } satisfies GeocodeResponse);
  }

  try {
    const url = new URL(GEOCODE_URL);
    url.searchParams.set("name", query);
    url.searchParams.set("count", "10");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`geocoding failed (${res.status})`);

    const json = (await res.json()) as { results?: unknown };
    return Response.json({
      places: filterNhPlaces(json.results),
      offline: false,
    } satisfies GeocodeResponse);
  } catch (error) {
    console.warn("Geocoding lookup failed; client will use curated towns.", error);
    return Response.json(
      { places: [], offline: true } satisfies GeocodeResponse,
      { status: 200 },
    );
  }
}
