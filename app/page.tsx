import Link from "next/link";
import { NewsCard } from "@/components/NewsCard";
import { Sparkline } from "@/components/Sparkline";
import { VerdictBadge } from "@/components/VerdictBadge";
import { codeIcon, codeLabel } from "@/lib/weather-icons";
import { buildDayCards } from "@/lib/weather-forecast";
import { earliestDate, pct, shortDate, usd } from "@/lib/format";
import { predictFuel } from "@/lib/predict";
import { getFuelSnapshot } from "@/lib/sources/eia";
import { getStocksSnapshot, isSampleSource } from "@/lib/sources/stocks";
import { getNewsSnapshot } from "@/lib/sources/news";
import { getWeatherSnapshot } from "@/lib/sources/weather";
import { getStatewideRange } from "@/lib/sources/weather-range";

export const dynamic = "force-dynamic";

function StockSquircle({
  symbol,
  price,
  changePct,
  href,
}: {
  symbol: string;
  price: number;
  changePct: number;
  href: string;
}) {
  const up = changePct >= 0;
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm transition hover:border-border-hover"
    >
      <span className="text-sm font-semibold text-text-primary">{symbol}</span>
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-text-primary tabular-nums">
          {usd(price)}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${
            up
              ? "border-up-subtle bg-up-subtle text-up"
              : "border-down-subtle bg-down-subtle text-down"
          }`}
        >
          {up ? "▲" : "▼"} {pct(changePct, 2)}
        </span>
      </div>
    </Link>
  );
}

export default async function HomePage() {
  const [fuel, weather, stocks, news] = await Promise.all([
    getFuelSnapshot(),
    getWeatherSnapshot(),
    getStocksSnapshot(),
    getNewsSnapshot(),
  ]);

  const gasoline = predictFuel(fuel.gasoline);
  const diesel = predictFuel(fuel.diesel);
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
  const alertCount = weather.alerts?.length ?? 0;

  const dayCards = buildDayCards(weather.days);
  const today = dayCards[0];
  const tomorrow = dayCards[1];

  const CARD =
    "rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-border-hover hover:shadow";

  return (
    <div className="space-y-4">
      {/* Weather hero — replaces NH Driver Briefing */}
      <Link href="/weather" className="block">
        <section
          className="rounded-2xl border bg-surface p-5 shadow-sm"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="text-[3.5rem] leading-none">{codeIcon(weather.weatherCode)}</span>
              <div>
                <p className="text-5xl font-semibold tracking-tight text-text-primary">
                  {weather.currentTempF}°
                </p>
                <p className="mt-0.5 text-sm text-text-secondary">
                  {codeLabel(weather.weatherCode)} · Feels like {weather.currentTempF}°
                </p>
              </div>
            </div>

            <div className="hidden sm:block h-10 w-px bg-border" style={{ backgroundColor: "var(--border)" }} />

            <div className="flex flex-col gap-1 text-xs text-text-muted">
              <p className="font-medium text-text-secondary">
                Today: {today?.icon} {today?.maxF}°/{today?.minF}° — {today?.description}
              </p>
              {tomorrow && (
                <p className="text-text-faint">
                  Tomorrow: {tomorrow.icon} {tomorrow.maxF}°/{tomorrow.minF}° — {tomorrow.description}
                </p>
              )}
            </div>

            <div className="hidden md:block h-10 w-px bg-border" style={{ backgroundColor: "var(--border)" }} />

            <div className="text-xs text-text-faint text-right">
              <p className="text-text-secondary">
                NH: {range.min}°–{range.max}°
              </p>
              <p className="mt-0.5">{range.minTown} to {range.maxTown}</p>
              <p className="mt-0.5">{weather.location}</p>
            </div>
          </div>
        </section>
      </Link>

      {/* 3-column grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Column 1 — Breaking News */}
        <div className="lg:col-span-1">
          <NewsCard articles={news.articles} />
        </div>

        {/* Column 2 — Markets as squircles + Fuel */}
        <div className="space-y-4">
          <section className={CARD}>
            <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
              Markets · {stocksSample ? "Sample" : "Delayed"}
            </h2>
            <div className="mt-3 space-y-2.5">
              {spy && (
                <StockSquircle
                  symbol="SPY"
                  price={spy.price}
                  changePct={spy.changePct}
                  href="/stocks"
                />
              )}
              {xle && (
                <StockSquircle
                  symbol="XLE"
                  price={xle.price}
                  changePct={xle.changePct}
                  href="/stocks"
                />
              )}
              {topMover && (
                <StockSquircle
                  symbol={topMover.symbol}
                  price={topMover.price}
                  changePct={topMover.changePct}
                  href="/stocks"
                />
              )}
            </div>
            <p className="mt-3 text-xs text-text-faint">
              <Link href="/stocks" className="underline hover:text-text-secondary">
                See all {stocks.quotes.length} stocks
              </Link>
            </p>
          </section>

          {/* Fuel squircles */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/fuel" className={CARD}>
              <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
                Gas · NE
              </h2>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold text-text-primary">
                  {usd(gasoline.current, 3)}
                </p>
                <Sparkline
                  data={fuel.gasoline.points}
                  width={64}
                  height={24}
                  color="var(--chart-accent)"
                />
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
                <Sparkline
                  data={fuel.diesel.points}
                  width={64}
                  height={24}
                  color="var(--chart-accent-alt)"
                />
              </div>
              <div className="mt-1.5">
                <VerdictBadge verdict={diesel.verdict} label={diesel.headline} />
              </div>
            </Link>
          </div>
        </div>

        {/* Column 3 — Weather now */}
        <div className="space-y-4">
          <Link
            href="/weather"
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-border-hover hover:shadow"
          >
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

            {alertCount > 0 && (
              <div
                className="mt-3 rounded-xl border bg-amber-subtle px-3 py-2"
                style={{ borderColor: "var(--amber-bg)" }}
              >
                <p className="text-xs font-medium text-amber-text uppercase tracking-wide">
                  ⚠ {alertCount} Alert{alertCount > 1 ? "s" : ""}
                </p>
                <p className="mt-0.5 text-xs text-amber-text">
                  {weather.alerts![0].headline}
                </p>
              </div>
            )}

            {alertCount === 0 && (
              <div className="mt-3 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-center text-xs text-text-faint">
                No active weather alerts.
              </div>
            )}
          </Link>
        </div>{/* end col 3 */}

      </div>{/* end 3-col grid */}

      <p className="text-xs text-text-faint">
        New England (PADD 1A) weekly averages through {fuelAsOf}.
      </p>
    </div>
  );
}