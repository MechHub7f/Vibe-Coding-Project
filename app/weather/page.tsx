import type { Metadata } from "next";
import { WeatherSearchIcon } from "@/components/WeatherSearchIcon";
import { DEFAULT_TOWN_ID, findTown } from "@/lib/config";
import { shortDate } from "@/lib/format";
import { codeIcon, codeLabel } from "@/lib/weather-icons";
import { buildDayCards } from "@/lib/weather-forecast";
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
  const icon = codeIcon(weather.weatherCode);
  const dayCards = buildDayCards(weather.days);

  return (
    <div className="space-y-4">
      {/* Search icon */}
      <div className="relative flex items-center justify-between">
        <p className="text-xs font-medium tracking-wide text-text-muted uppercase">
          {heading}
        </p>
        <WeatherSearchIcon />
      </div>

      {/* Fallback notice */}
      {notice && (
        <p role="status" className="rounded-xl border px-4 py-2.5 text-sm text-amber-text border-border-amber bg-amber-subtle">
          {notice}
        </p>
      )}

      {/* Current conditions hero */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="text-[4rem] leading-none">{icon}</span>
          <div>
            <p className="text-6xl font-semibold tracking-tight text-text-primary">
              {weather.currentTempF}°
            </p>
            <p className="mt-1 text-sm text-text-secondary">
              {codeLabel(weather.weatherCode)}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-text-faint">
          <span>{subtitle}</span>
          <span>·</span>
          <span>Feels like {weather.currentTempF}°</span>
          <span>·</span>
          <span>As of {asOf}</span>
        </div>
      </section>

      {/* 7-day forecast */}
      <section className="space-y-2">
        {dayCards.map((day) => (
          <div
            key={day.date}
            className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-16 shrink-0">
                <p className="text-xs font-medium text-text-muted">
                  {day.label}
                </p>
              </div>
              <span className="text-xl">{day.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-primary">
                  {day.maxF}°/{day.minF}°
                </p>
                <p className="mt-0.5 text-xs text-text-muted truncate">
                  {day.description}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs text-text-faint">precip</p>
                <p className="text-sm font-medium text-text-primary">
                  {day.precipProb}%
                </p>
              </div>
            </div>
          </div>
        ))}
      </section>

      <p className="text-xs text-text-faint">
        Source: {weather.source} · as of {asOf}.
      </p>
    </div>
  );
}