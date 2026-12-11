import type { Metadata } from "next";
import Link from "next/link";
import { WeatherSearch } from "@/components/WeatherSearch";
import { DEFAULT_TOWN_ID, NH_TOWNS, findTown } from "@/lib/config";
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
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Weather</h1>
        <p className="mt-2 text-slate-600">
          Current conditions and a 7-day outlook for {heading}.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <WeatherSearch activeTownId={coords ? "" : town.id} />
      </section>

      <nav aria-label="Choose a town" className="flex flex-wrap gap-2">
        {NH_TOWNS.map((entry) => {
          const active = !coords && entry.id === town.id;
          return (
            <Link
              key={entry.id}
              href={`/weather?town=${entry.id}`}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "rounded-full border border-slate-900 bg-slate-900 px-4 py-1.5 text-sm font-medium text-white"
                  : "rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm text-slate-600 hover:text-slate-900"
              }
            >
              {entry.shortLabel}
            </Link>
          );
        })}
      </nav>

      {notice && (
        <p
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800"
        >
          {notice}
        </p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">{weather.location}</p>
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
            <p className="mt-1 text-5xl font-semibold tracking-tight">
              {weather.currentTempF}°F
            </p>
            <p className="mt-1 text-slate-600">{weather.currentCondition}</p>
          </div>
          <p className="text-xs text-slate-500">
            Colder days generally mean higher heating demand.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {weather.days.map((day) => (
          <div
            key={day.date}
            className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">
              {weekday(day.date)}
            </p>
            <p className="mt-2 text-xl font-semibold">{day.maxF}°</p>
            <p className="text-sm text-slate-500">{day.minF}°</p>
            <p className="mt-2 text-xs text-slate-500">
              {day.precipProb}% precip
            </p>
          </div>
        ))}
      </section>

      <p className="text-xs text-slate-500">
        Source: {weather.source} · as of {asOf}.
      </p>
    </div>
  );
}
