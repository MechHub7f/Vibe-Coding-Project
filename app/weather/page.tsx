import type { Metadata } from "next";
import { WeatherSearchIcon } from "@/components/WeatherSearchIcon";
import { DEFAULT_TOWN_ID, findTown } from "@/lib/config";
import { shortDate, weekday } from "@/lib/format";
import { codeIcon } from "@/lib/weather-icons";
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
  const condition = weather.currentCondition;

  return (
    <div className="space-y-4">
      {/* Header with town name and search icon */}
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
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-text-muted uppercase">
              {heading}
            </p>
            <p className="mt-0.5 text-xs text-text-faint">{subtitle}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-5">
          <span className="text-[4.5rem] leading-none">{icon}</span>
          <div>
            <p className="text-6xl font-semibold tracking-tight text-text-primary">
              {weather.currentTempF}°
            </p>
            <p className="mt-1 text-base text-text-secondary">{condition}</p>
          </div>
        </div>
        <p className="mt-4 text-xs text-text-faint">
          Feels like {weather.currentTempF}° · {subtitle}
        </p>
      </section>

      {/* 7-day forecast */}
      <section className="grid grid-cols-7 gap-2">
        {weather.days.map((day, idx) => {
          // Daily icons from the first day's conditions (we don't have per-day WMO codes,
          // so we reuse the current icon and vary by precip probability for visual variety)
          const dayIcons = ["☀️", "⛅", "☁️", "🌧", "🌨", "⛈", "🌦"];
          const dayIcon = day.precipProb >= 70
            ? day.minF <= 32 ? "🌨" : "🌧"
            : day.precipProb >= 30
              ? "🌦"
              : day.precipProb >= 10
                ? "⛅"
                : "☀️";
          return (
            <div
              key={day.date}
              className="rounded-xl border border-border bg-surface px-2 py-3 text-center shadow-sm"
            >
              <p className="text-xs font-medium text-text-muted">
                {idx === 0 ? "Now" : weekday(day.date)}
              </p>
              <p className="mt-2 text-xl">{dayIcon}</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">
                {day.maxF}°
              </p>
              <p className="text-xs text-text-muted">{day.minF}°</p>
              <p className="mt-1 text-2xs text-text-faint">
                {day.precipProb}%
              </p>
            </div>
          );
        })}
      </section>

      <p className="text-xs text-text-faint">
        Source: {weather.source} · as of {asOf}.
      </p>
    </div>
  );
}