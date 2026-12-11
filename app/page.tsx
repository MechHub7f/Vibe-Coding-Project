import Link from "next/link";
import { VerdictBadge } from "@/components/VerdictBadge";
import { earliestDate, pct, shortDate, usd } from "@/lib/format";
import { predictFuel } from "@/lib/predict";
import { getFuelSnapshot } from "@/lib/sources/eia";
import { getStocksSnapshot, isSampleSource } from "@/lib/sources/stocks";
import { getWeatherSnapshot } from "@/lib/sources/weather";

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
  const stockUp = topStock ? topStock.changePct >= 0 : false;
  const stocksSample = isSampleSource(stocks.source);
  const fuelAsOf = shortDate(
    earliestDate(
      [fuel.gasoline.points.at(-1)?.date, fuel.diesel.points.at(-1)?.date],
      fuel.retrievedAt,
    ),
  );

  const CARD_BASE =
    "rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-border-hover hover:shadow";

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
          <Link href="/fuel" className={CARD_BASE}>
            <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
              Gasoline · New England
            </h2>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-text-primary">
              {usd(gasoline.current, 3)}
              <span className="ml-1 text-base font-normal text-text-secondary">
                /gal
              </span>
            </p>
            <div className="mt-2 flex items-center gap-2">
              <VerdictBadge
                verdict={gasoline.verdict}
                label={gasoline.headline}
              />
              <span className="text-xs text-text-muted">{gasoline.detail}</span>
            </div>
          </Link>

          <Link href="/fuel" className={CARD_BASE}>
            <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
              Diesel · New England
            </h2>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-text-primary">
              {usd(diesel.current, 3)}
              <span className="ml-1 text-base font-normal text-text-secondary">
                /gal
              </span>
            </p>
            <div className="mt-2 flex items-center gap-2">
              <VerdictBadge
                verdict={diesel.verdict}
                label={diesel.headline}
              />
              <span className="text-xs text-text-muted">{diesel.detail}</span>
            </div>
          </Link>
        </div>

        <Link href="/weather" className={CARD_BASE}>
          <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
            Weather · {weather.location}
          </h2>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-text-primary">
            {weather.currentTempF}°
          </p>
          <p className="mt-1.5 text-sm text-text-secondary">
            {weather.currentCondition} · {weather.days.length}-day outlook
          </p>
          <p className="mt-1 text-xs text-text-faint">
            as of {shortDate(weather.retrievedAt)}
          </p>
        </Link>

        <Link href="/stocks" className={CARD_BASE}>
          <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
            Stocks · {stocksSample ? "Sample data" : "Delayed"}
          </h2>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-text-primary">
            {topStock ? usd(topStock.price) : "—"}
          </p>
          <p className="mt-1.5 text-sm text-text-secondary">
            {topStock ? (
              <>
                {topStock.symbol} ·{" "}
                <span className={stockUp ? "text-up" : "text-down"}>
                  {pct(topStock.changePct, 2)}
                </span>{" "}
                last close
              </>
            ) : (
              "No quotes available"
            )}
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
