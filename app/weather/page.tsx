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

const SEVERITY_STYLES: Record<string, string> = {
  warning: "bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300",
  watch: "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-900/30 dark:border-amber-800 dark:text-amber-300",
  advisory: "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-300",
};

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
  const alerts = weather.alerts ?? [];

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

      {/* Side-by-side: conditions + alerts */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Current conditions */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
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
            <div className="w-full sm:w-56 shrink-0 rounded-xl bg-surface-subtle px-4 py-3 text-sm leading-relaxed text-text-secondary">
              {dayCards[0]?.description}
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

        {/* Alerts sidebar */}
        <section className="space-y-3">
          {alerts.length > 0 && (
            <p className="text-xs font-medium tracking-wide text-text-muted uppercase px-1">
              Alerts ({alerts.length})
            </p>
          )}
          {alerts.map((alert, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-4 ${SEVERITY_STYLES[alert.severity] ?? SEVERITY_STYLES.advisory}`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide">
                {alert.severity}
              </p>
              <p className="mt-1 text-sm font-medium">{alert.headline}</p>
              <p className="mt-1 text-xs opacity-80">{alert.description.slice(0, 200)}</p>
              {alert.end && (
                <p className="mt-2 text-xs opacity-60">
                  Until {shortDate(alert.end)}
                </p>
              )}
            </div>
          ))}
          {alerts.length === 0 && (
            <div className="rounded-xl border border-border bg-surface-subtle px-4 py-6 text-center text-xs text-text-faint">
              No active alerts for this area.
            </div>
          )}
        </section>
      </div>

      {/* 7-day forecast */}
      <section className="space-y-2">
        {dayCards.map((day) => (
          <div
            key={day.date}
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-16 shrink-0">
                <p className="text-xs font-medium text-text-muted">{day.label}</p>
              </div>
              <span className="text-xl">{day.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-primary">
                  {day.maxF}°/{day.minF}°
                </p>
                <p className="mt-1 text-sm leading-relaxed text-text-muted">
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