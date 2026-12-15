import type { Metadata } from "next";
import { FuelCalculator } from "@/components/FuelCalculator";
import { FuelHistory } from "@/components/FuelHistory";
import { PriceChart } from "@/components/PriceChart";
import { VerdictBadge } from "@/components/VerdictBadge";
import { earliestDate, pct, shortDate, usd } from "@/lib/format";
import { predictFuel } from "@/lib/predict";
import { getFuelSnapshot } from "@/lib/sources/eia";
import type { FuelPrediction, FuelSeries } from "@/lib/types";

export const metadata: Metadata = { title: "Fuel" };
export const dynamic = "force-dynamic";

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl bg-surface-subtle px-3.5 py-2.5">
      <p className="text-xs text-text-muted">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-text-primary">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-text-faint">{hint}</p>}
    </div>
  );
}

function FuelBlock({
  series,
  prediction,
  color,
}: {
  series: FuelSeries;
  prediction: FuelPrediction;
  color: string;
}) {
  const rising = prediction.changePct7d >= 0;

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-text-muted uppercase">
            {series.label}
          </p>
          <p className="mt-0.5 text-xs text-text-faint">
            {series.region} · {series.unit} · weekly
          </p>
        </div>
        <VerdictBadge verdict={prediction.verdict} label={prediction.headline} />
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-3">
        <p className="text-5xl font-semibold tracking-tight text-text-primary">
          {usd(prediction.current, 3)}
        </p>
        <p className={`text-sm font-medium ${rising ? "text-down" : "text-up"}`}>
          {pct(prediction.changePct7d)} this week
        </p>
      </div>

      <p className="mt-2 text-sm text-text-secondary">{prediction.detail}</p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="4-week average" value={usd(prediction.avg4w, 3)} />
        <Stat label="vs 4-week average" value={pct(prediction.vsAvg4wPct)} />
        <Stat
          label="Next week (projected)"
          value={usd(prediction.trend7d, 3)}
          hint={pct(prediction.trendPct7d)}
        />
        <Stat label="Confidence" value={prediction.confidence} />
      </div>

      {prediction.vsYearAgoPct !== null && (
        <p className="mt-3 text-xs text-text-muted">
          {pct(prediction.vsYearAgoPct)} vs same week a year ago.
        </p>
      )}

      <details className="mt-4 rounded-xl border border-border-subtle bg-surface-subtle px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium text-text-secondary">
          How this signal is calculated
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Momentum (1 week)" value={pct(prediction.changePct7d)} />
          <Stat label="Momentum (2 weeks)" value={pct(prediction.changePct2w)} />
          <Stat
            label="vs 12-week average"
            value={
              prediction.vsAvg12wPct === null
                ? "—"
                : pct(prediction.vsAvg12wPct)
            }
            hint={prediction.avg12w === null ? undefined : usd(prediction.avg12w, 3)}
          />
          <Stat
            label="8-week volatility"
            value={`${prediction.volatility}%`}
            hint={`confidence: ${prediction.confidence}`}
          />
        </div>
        <p className="mt-3 text-xs text-text-muted">
          Verdict is <strong className="font-medium">good</strong> when the price
          sits at least 1.5% below its 4-week average and is flat or falling,
          and{" "}
          <strong className="font-medium">wait</strong> when it sits at least
          1.5% above and is flat or rising. Confidence falls to medium above
          1.5% weekly volatility and low above 3% (or with under 12 weeks of
          data).
        </p>
      </details>

      <div className="mt-6">
        <PriceChart data={series.points} color={color} height={240} />
      </div>
    </section>
  );
}

export default async function FuelPage() {
  const fuel = await getFuelSnapshot();
  const gasoline = predictFuel(fuel.gasoline);
  const diesel = predictFuel(fuel.diesel);
  const dataAsOf = shortDate(
    earliestDate(
      [fuel.gasoline.points.at(-1)?.date, fuel.diesel.points.at(-1)?.date],
      fuel.retrievedAt,
    ),
  );

  return (
    <div className="space-y-4">
      <div className="space-y-4">
        <FuelBlock series={fuel.gasoline} prediction={gasoline} color="var(--chart-accent)" />
        <FuelBlock series={fuel.diesel} prediction={diesel} color="var(--chart-accent-alt)" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FuelHistory points={fuel.gasoline.points} label="Gasoline" color="var(--chart-accent)" />
        <FuelHistory points={fuel.diesel.points} label="Diesel" color="var(--chart-accent-alt)" />
      </div>

      <FuelCalculator gasoline={gasoline} diesel={diesel} />

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-text-faint">
        <p>
          Source: {fuel.source}
          {fuel.isSample && " (committed fixture — not a live feed)"} · data
          through {dataAsOf}.
        </p>
        <a
          href="/api/fuel/export"
          download
          className="text-text-secondary underline hover:text-text-primary"
        >
          Download CSV
        </a>
        <a
          href="/api/fuel/export?format=json"
          download
          className="text-text-secondary underline hover:text-text-primary"
        >
          JSON
        </a>
      </div>
    </div>
  );
}
