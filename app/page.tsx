import Link from "next/link";
import { Sparkline } from "@/components/Sparkline";
import { VerdictBadge } from "@/components/VerdictBadge";
import { earliestDate, pct, shortDate, usd } from "@/lib/format";
import { predictFuel } from "@/lib/predict";
import { getFuelSnapshot } from "@/lib/sources/eia";
import { getStocksSnapshot, isSampleSource } from "@/lib/sources/stocks";
import { getWeatherSnapshot } from "@/lib/sources/weather";
import { getStatewideRange, buildBriefing } from "@/lib/sources/weather-range";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [fuel, weather, stocks] = await Promise.all([
    getFuelSnapshot(),
    getWeatherSnapshot(),
    getStocksSnapshot(),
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

  // Statewide temperature spread
  const range = getStatewideRange();

  // Market pulse: SPY, XLE (energy ETF → relates to fuel), and top mover
  const quotes = stocks.quotes;
  const spy = quotes.find((q) => q.symbol === "SPY");
  const xle = quotes.find((q) => q.symbol === "XLE");
  const topMover = [...quotes].sort(
    (a, b) => Math.abs(b.changePct) - Math.abs(a.changePct),
  )[0];

  // Briefing
  const briefing = buildBriefing(gasoline, diesel, weather, range, topStock);

  const CARD_BASE =
    "rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-border-hover hover:shadow";

  return (
    <div className="space-y-4">
      {/* ── Cross-domain briefing ─────────────────── */}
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

      {/* ── Fuel + Weather grid ───────────────────── */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
          {/* Gasoline */}
          <Link href="/fuel" className={CARD_BASE}>
            <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
              Gasoline · NE
            </h2>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-3xl font-semibold tracking-tight text-text-primary">
                {usd(gasoline.current, 3)}
                <span className="ml-1 text-base font-normal text-text-secondary">
                  /gal
                </span>
              </p>
              <Sparkline
                data={fuel.gasoline.points}
                width={80}
                height={28}
                color="var(--chart-accent)"
              />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <VerdictBadge
                verdict={gasoline.verdict}
                label={gasoline.headline}
              />
              <span className="text-xs text-text-muted">{gasoline.detail}</span>
            </div>
          </Link>

          {/* Diesel */}
          <Link href="/fuel" className={CARD_BASE}>
            <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
              Diesel · NE
            </h2>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-3xl font-semibold tracking-tight text-text-primary">
                {usd(diesel.current, 3)}
                <span className="ml-1 text-base font-normal text-text-secondary">
                  /gal
                </span>
              </p>
              <Sparkline
                data={fuel.diesel.points}
                width={80}
                height={28}
                color="var(--chart-accent-alt)"
              />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <VerdictBadge
                verdict={diesel.verdict}
                label={diesel.headline}
              />
              <span className="text-xs text-text-muted">{diesel.detail}</span>
            </div>
          </Link>
        </div>

        {/* Weather */}
        <Link href="/weather" className={CARD_BASE}>
          <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
            Weather · NH statewide
          </h2>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="text-3xl font-semibold tracking-tight text-text-primary">
              {weather.currentTempF}°
            </p>
            <p className="text-right text-xs text-text-faint">
              {range.min}°–{range.max}° across NH
            </p>
          </div>
          <p className="mt-1.5 text-sm text-text-secondary">
            {weather.currentCondition} · {weather.days.length}-day outlook
          </p>
          <p className="mt-1 text-xs text-text-faint">
            {range.minTown} {range.min}° to {range.maxTown} {range.max}° · as of{" "}
            {shortDate(weather.retrievedAt)}
          </p>
        </Link>

        {/* Market pulse */}
        <Link href="/stocks" className={CARD_BASE}>
          <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
            Markets · {stocksSample ? "Sample data" : "Delayed"}
          </h2>
          <div className="mt-2 space-y-2">
            {spy && (
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-text-primary">
                  SPY
                </span>
                <span className="text-sm font-medium text-text-primary">
                  {usd(spy.price)}
                </span>
                <span
                  className={`text-xs ${
                    spy.changePct >= 0 ? "text-up" : "text-down"
                  }`}
                >
                  {pct(spy.changePct, 2)}
                </span>
              </div>
            )}
            {xle && (
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-text-primary">
                  XLE
                </span>
                <span className="text-sm font-medium text-text-primary">
                  {usd(xle.price)}
                </span>
                <span
                  className={`text-xs ${
                    xle.changePct >= 0 ? "text-up" : "text-down"
                  }`}
                >
                  {pct(xle.changePct, 2)}
                </span>
              </div>
            )}
            {topMover && topMover.symbol !== "SPY" && topMover.symbol !== "XLE" && (
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-text-secondary">
                  {topMover.symbol} (mover)
                </span>
                <span className="text-sm font-medium text-text-primary">
                  {usd(topMover.price)}
                </span>
                <span
                  className={`text-xs ${
                    topMover.changePct >= 0 ? "text-up" : "text-down"
                  }`}
                >
                  {pct(topMover.changePct, 2)}
                </span>
              </div>
            )}
          </div>
          <p className="mt-2 text-xs text-text-faint">
            Last close {shortDate(stocks.retrievedAt)} ·{" "}
            <Link
              href="/stocks"
              className="underline hover:text-text-secondary"
            >
              See all {stocks.quotes.length} tracked stocks
            </Link>
          </p>
        </Link>
      </div>

      <p className="text-xs text-text-faint">
        New England (PADD 1A) weekly averages through {fuelAsOf}. Signals are
        short-term heuristics, not guarantees.
      </p>
    </div>
  );
}