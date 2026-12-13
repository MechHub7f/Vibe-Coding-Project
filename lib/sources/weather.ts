import { cached } from "@/lib/cache";
import {
  DATA_TTL_MS,
  DEFAULT_TOWN_ID,
  findTown,
  USE_LIVE_DATA,
} from "@/lib/config";
import type { WeatherDay, WeatherSnapshot } from "@/lib/types";
import weatherFixture from "@/fixtures/weather.json";
import weatherTownsFixture from "@/fixtures/weather-towns.json";

const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";

type OpenMeteoResponse = {
  current?: { temperature_2m?: number; weather_code?: number };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    weather_code?: number[];
    wind_speed_10m_max?: number[];
    wind_direction_10m_dominant?: number[];
  };
  alerts?: Array<{
    event: string;
    headline: string;
    severity: "warning" | "watch" | "advisory";
    start: string;
    end: string;
    description: string;
  }>;
};

const WEATHER_CODES: Record<number, string> = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Freezing fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

function codeLabel(code: number | undefined): string {
  if (code === undefined) return "Mixed conditions";
  return WEATHER_CODES[code] ?? "Mixed conditions";
}

type Town = ReturnType<typeof findTown>;

/** The committed fixture for a town. Concord has its own file; the rest share one. */
function fixtureFor(town: Town): WeatherSnapshot {
  if (town.id === DEFAULT_TOWN_ID) {
    return weatherFixture as WeatherSnapshot;
  }
  const towns = weatherTownsFixture as Record<string, WeatherSnapshot>;
  return towns[town.id] ?? (weatherFixture as WeatherSnapshot);
}

type Place = { name: string; latitude: number; longitude: number };

async function fetchForecast(place: Place): Promise<WeatherSnapshot> {
  const url = new URL(OPEN_METEO_URL);
  url.searchParams.set("latitude", String(place.latitude));
  url.searchParams.set("longitude", String(place.longitude));
  url.searchParams.set("current", "temperature_2m,weather_code");
  url.searchParams.set(
    "daily",
    "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,wind_speed_10m_max,wind_direction_10m_dominant",
  );
  url.searchParams.set("temperature_unit", "fahrenheit");
  url.searchParams.set("timezone", "America/New_York");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("alerts", "true");

  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Open-Meteo request failed (${res.status})`);
  }

  const json = (await res.json()) as OpenMeteoResponse;
  const daily = json.daily;
  if (!daily?.time) {
    throw new Error("Open-Meteo response missing daily forecast");
  }

  const days: WeatherDay[] = daily.time.map((date, index) => ({
    date,
    maxF: Math.round(daily.temperature_2m_max?.[index] ?? 0),
    minF: Math.round(daily.temperature_2m_min?.[index] ?? 0),
    precipProb: Math.round(daily.precipitation_probability_max?.[index] ?? 0),
    weatherCode: daily.weather_code?.[index],
    windSpeed: Math.round(daily.wind_speed_10m_max?.[index] ?? 0),
    windDir: daily.wind_direction_10m_dominant?.[index],
  }));

  return {
    location: place.name,
    currentTempF: Math.round(json.current?.temperature_2m ?? days[0]?.maxF ?? 0),
    currentCondition: codeLabel(json.current?.weather_code),
    weatherCode: json.current?.weather_code,
    days,
    alerts: json.alerts?.map((a) => ({
      event: a.event,
      headline: a.headline,
      severity: ["warning", "watch", "advisory"].includes(a.severity)
        ? (a.severity as "warning" | "watch" | "advisory")
        : "advisory",
      start: a.start,
      end: a.end,
      description: a.description,
    })),
    source: "Open-Meteo",
    retrievedAt: new Date().toISOString(),
  };
}

export async function getWeatherSnapshot(
  townId: string = DEFAULT_TOWN_ID,
): Promise<WeatherSnapshot> {
  const town = findTown(townId);

  return cached(`weather:${town.id}`, DATA_TTL_MS, async () => {
    if (!USE_LIVE_DATA) {
      return fixtureFor(town);
    }

    try {
      return await fetchForecast(town);
    } catch (error) {
      console.warn(
        `Open-Meteo fetch failed for ${town.name}, serving fixture data.`,
        error,
      );
      return fixtureFor(town);
    }
  });
}

/**
 * Forecast for an arbitrary geocoded point (town search results).
 *
 * Open-Meteo needs no API key, so this path always attempts a live fetch —
 * that is what makes town search work on the fixtures-first public demo.
 * There is no fixture for an arbitrary point, so a failure returns `null`
 * and the page falls back to the default town with a visible note.
 */
export async function getWeatherSnapshotForCoords(
  latitude: number,
  longitude: number,
  label: string,
): Promise<WeatherSnapshot | null> {
  const key = `weather:coords:${latitude.toFixed(3)},${longitude.toFixed(3)}`;

  return cached(key, DATA_TTL_MS, async () => {
    try {
      return await fetchForecast({ name: label, latitude, longitude });
    } catch (error) {
      console.warn(`Open-Meteo fetch failed for ${label} (${latitude}, ${longitude}).`, error);
      return null;
    }
  });
}
