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
    <div className="space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <WeatherSearch />
      </section>

      {notice && (
        <p role="status" className="rounded-xl border px-4 py-2.5 text-sm text-amber-text border-border-amber bg-amber-subtle">
          {notice}
        </p>
      )}

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <p className="text-xs font-medium tracking-wide text-text-muted uppercase">
          {coords ? `Live — ${heading}` : heading}
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-6xl font-semibold tracking-tight text-text-primary">
              {weather.currentTempF}°
            </p>
            <p className="mt-1.5 text-base text-text-secondary">
              {weather.currentCondition}
            </p>
          </div>
          <p className="max-w-xs text-xs text-text-muted">
            {subtitle}. Colder days generally mean higher heating demand.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {weather.days.map((day) => (
          <div
            key={day.date}
            className="rounded-xl border border-border bg-surface px-3 py-3.5 text-center shadow-sm"
          >
            <p className="text-xs font-medium text-text-muted">
              {weekday(day.date)}
            </p>
            <p className="mt-2 text-xl font-semibold text-text-primary">
              {day.maxF}°
            </p>
            <p className="text-sm text-text-secondary">{day.minF}°</p>
            <p className="mt-1.5 text-2xs text-text-faint">{day.precipProb}% precip</p>
          </div>
        ))}
      </section>

      <p className="text-xs text-text-faint">
        Source: {weather.source} · as of {asOf}.
      </p>
    </div>
  );
}
