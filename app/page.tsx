import Link from "next/link";
import { NewsCard } from "@/components/NewsCard";
import { Sparkline } from "@/components/Sparkline";
import { VerdictBadge } from "@/components/VerdictBadge";
import { codeIcon } from "@/lib/weather-icons";
import { earliestDate, pct, shortDate, usd } from "@/lib/format";
import { predictFuel } from "@/lib/predict";
import { getFuelSnapshot } from "@/lib/sources/eia";
import { getStocksSnapshot, isSampleSource } from "@/lib/sources/stocks";
import { getNewsSnapshot } from "@/lib/sources/news";
import { getWeatherSnapshot } from "@/lib/sources/weather";
import { getStatewideRange, buildBriefing } from "@/lib/sources/weather-range";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [fuel, weather, stocks, news] = await Promise.all([
    getFuelSnapshot(),
    getWeatherSnapshot(),
    getStocksSnapshot(),
    getNewsSnapshot(),
  ]);

  const gasoline = predictFuel(fuel.gasoline);
  const diesel = predictFuel(fuel.diesel);
  const topStock = stocks.quotes[0];
  const stocksSample = isSampleSource(stocks.source);
  const fuelAsOf = shortDate(
    earliestDate(
      [fuel.gasoline.points.at(-1)?.date, fuel.diesel.points.at(-1)?.date],
      fuel.retrievedAt,
    ),
  );

  const range = getStatewideRange();
  const quotes = stocks.quotes;
  const spy = quotes.find((q) => q.symbol === "SPY");
  const xle = quotes.find((q) => q.symbol === "XLE");
  const topMover = [...quotes].sort(
    (a, b) => Math.abs(b.changePct) - Math.abs(a.changePct),
  )[0];

  const briefing = buildBriefing(gasoline, diesel, weather, range, topStock);
  const alertCount = weather.alerts?.length ?? 0;

  const CARD =
    "rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-border-hover hover:shadow";

  return (
    <div className="space-y-4">
      {/* NH Driver Briefing */}
      <section
        className="rounded-2xl border bg-surface-subtle p-5"
        style={{ borderColor: "var(--border)" }}
      >
        <p className="text-xs font-medium tracking-wide text-text-muted uppercase">
          NH Driver Briefing
        </p>
        <p className="mt-2 text-sm leading-relaxed text-text-primary">
          {briefing.intro + " " + briefing.fuelLine + " " + briefing.weatherLine}{" "}
          {briefing.marketLine}
        </p>
      </section>

      {/* 3-column grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Column 1 — Breaking News */}
        <div className="lg:col-span-1">
          <NewsCard articles={news.articles} />
        </div>

        {/* Column 2 — Markets */}
        <div className="space-y-4">
          <Link href="/stocks" className={CARD}>
            <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
              Markets · {stocksSample ? "Sample" : "Delayed"}
            </h2>
            <div className="mt-3 space-y-2.5">
              {spy && (
                <div className="flex items-baseline justify-between py-1">
                  <span className="text-sm font-medium text-text-primary">SPY</span>
                  <span className="text-sm font-medium text-text-primary">{usd(spy.price)}</span>
                  <span className={`text-xs ${spy.changePct >= 0 ? "text-up" : "text-down"}`}>
                    {pct(spy.changePct, 2)}
                  </span>
                </div>
              )}
              {xle && (
                <div className="flex items-baseline justify-between py-1">
                  <span className="text-sm font-medium text-text-primary">XLE</span>
                  <span className="text-sm font-medium text-text-primary">{usd(xle.price)}</span>
                  <span className={`text-xs ${xle.changePct >= 0 ? "text-up" : "text-down"}`}>
                    {pct(xle.changePct, 2)}
                  </span>
                </div>
              )}
              {topMover && (
                <div className="flex items-baseline justify-between py-1">
                  <span className="text-sm text-text-secondary">{topMover.symbol}</span>
                  <span className="text-sm font-medium text-text-primary">{usd(topMover.price)}</span>
                  <span className={`text-xs ${topMover.changePct >= 0 ? "text-up" : "text-down"}`}>
                    {pct(topMover.changePct, 2)}
                  </span>
                </div>
              )}
            </div>
            <p className="mt-3 text-xs text-text-faint">
              <Link href="/stocks" className="underline hover:text-text-secondary">
                See all {stocks.quotes.length} stocks
              </Link>
            </p>
          </Link>

          {/* Fuel mini column */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/fuel" className={CARD}>
              <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
                Gas · NE
              </h2>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-text-primary">
                  {usd(gasoline.current, 3)}
                </p>
                <Sparkline data={fuel.gasoline.points} width={64} height={24} color="var(--chart-accent)" />
              </div>
              <div className="mt-1.5">
                <VerdictBadge verdict={gasoline.verdict} label={gasoline.headline} />
              </div>
            </Link>
            <Link href="/fuel" className={CARD}>
              <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
                Diesel · NE
              </h2>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-text-primary">
                  {usd(diesel.current, 3)}
                </p>
                <Sparkline data={fuel.diesel.points} width={64} height={24} color="var(--chart-accent-alt)" />
              </div>
              <div className="mt-1.5">
                <VerdictBadge verdict={diesel.verdict} label={diesel.headline} />
              </div>
            </Link>
          </div>
        </div>

        {/* Column 3 — Weather now */}
        <div className="space-y-4">
          <Link href="/weather" className={CARD}>
            <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
              Weather · {weather.location}
            </h2>
            <div className="mt-2 flex items-center gap-3">
              <span className="text-3xl">{codeIcon(weather.weatherCode)}</span>
              <p className="text-4xl font-semibold text-text-primary">
                {weather.currentTempF}°
              </p>
            </div>
            <p className="mt-1 text-sm text-text-secondary">
              {weather.currentCondition} · {weather.days.length}-day outlook
            </p>
            <p className="mt-1 text-xs text-text-faint">
              Statewide: {range.min}°–{range.max}° · {range.minTown} to {range.maxTown}
            </p>
          </Link>

          {alertCount > 0 && (
            <Link
              href="/weather"
              className="rounded-2xl border bg-amber-subtle p-4 shadow-sm"
              style={{ borderColor: "var(--amber-bg)" }}
            >
              <p className="text-xs font-medium text-amber-text uppercase tracking-wide">
                ⚠ {alertCount} Weather Alert{alertCount > 1 ? "s" : ""}
              </p>
              <p className="mt-1 text-sm text-amber-text">
                {weather.alerts![0].headline}
              </p>
            </Link>
          )}

          {alertCount === 0 && (
            <div className="rounded-2xl border border-border bg-surface-subtle p-4 text-center text-xs text-text-faint">
              No active weather alerts in New Hampshire.
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-text-faint">
        New England (PADD 1A) weekly averages through {fuelAsOf}.
      </p>
    </div>
  );
}