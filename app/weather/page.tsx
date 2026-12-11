import type { Metadata } from "next";
import { WeatherSearch } from "@/components/WeatherSearch";
import { DEFAULT_TOWN_ID, findTown } from "@/lib/config";
import { shortDate, weekday } from "@/lib/format";
import { getWeatherSnapshot, getWeatherSnapshotForCoords } from "@/lib/sources/weather";
import { parseWeatherParams } from "@/lib/weather-search";
import type { WeatherSnapshot } from "@/lib/types";

export const metadata: Metadata = { title: "Weather" };
export const dynamic = "force-dynamic";

type SearchParams = { town?: string; lat?: string; lon?: string; label?: string };

export default async function WeatherPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { townId, coords } = parseWeatherParams(params);

  const town = findTown(townId);
  let weather: WeatherSnapshot;
  let notice: string | null = null;

  if (coords) {
    const live = await getWeatherSnapshotForCoords(
      coords.latitude,
      coords.longitude,
      coords.label,
    );
    if (live) {
      weather = live;
    } else {
      // No fixture exists for an arbitrary point: fall back visibly, never blank.
      notice = `Live forecast for ${coords.label} is unreachable — showing ${town.name} instead.`;
      weather = await getWeatherSnapshot(DEFAULT_TOWN_ID);
    }
  } else {
    weather = await getWeatherSnapshot(town.id);
  }

  const heading = coords ? coords.label : town.name;
  const subtitle = coords ? "Live forecast" : town.region;
  const asOf = shortDate(weather.retrievedAt);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <WeatherSearch />
      </section>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-2.5 text-sm text-amber-800"
        >
          {notice}
        </p>
      )}

      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">
          {coords ? `Live — ${heading}` : heading}
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-6xl font-semibold tracking-tight text-slate-900">
              {weather.currentTempF}°
            </p>
            <p className="mt-1.5 text-base text-slate-600">
              {weather.currentCondition}
            </p>
          </div>
          <p className="max-w-xs text-xs text-slate-500">
            {subtitle}. Colder days generally mean higher heating demand.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {weather.days.map((day) => (
          <div
            key={day.date}
            className="rounded-xl border border-slate-100 bg-white px-3 py-3.5 text-center shadow-sm"
          >
            <p className="text-xs font-medium text-slate-400">
              {weekday(day.date)}
            </p>
            <p className="mt-2 text-xl font-semibold text-slate-800">
              {day.maxF}°
            </p>
            <p className="text-sm text-slate-500">{day.minF}°</p>
            <p className="mt-1.5 text-2xs text-slate-400">
              {day.precipProb}% precip
            </p>
          </div>
        ))}
      </section>

      <p className="text-xs text-slate-400">
        Source: {weather.source} · as of {asOf}.
      </p>
    </div>
  );
}
