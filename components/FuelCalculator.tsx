"use client";

import { useState } from "react";
import { usd } from "@/lib/format";
import type { FuelPrediction } from "@/lib/types";

type FuelId = "gasoline" | "diesel";

const FUEL_OPTIONS: { id: FuelId; label: string }[] = [
  { id: "gasoline", label: "Gasoline" },
  { id: "diesel", label: "Diesel" },
];

const TANKS = [12, 15, 18, 21, 24];
const LEVELS = [
  { value: 0, label: "Empty" },
  { value: 0.25, label: "¼" },
  { value: 0.5, label: "½" },
  { value: 0.75, label: "¾" },
];

function Row({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle py-2.5 last:border-0">
      <span className="text-sm text-text-secondary">{label}</span>
      <span className="text-right">
        <span className="font-medium tabular-nums text-text-primary">{value}</span>
        {hint && <span className="ml-2 text-xs text-text-faint">{hint}</span>}
      </span>
    </div>
  );
}

function numberOr(raw: string, fallback: number): number {
  const trimmed = raw.trim();
  if (trimmed === "") return fallback;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function FuelCalculator({
  gasoline,
  diesel,
}: {
  gasoline: FuelPrediction;
  diesel: FuelPrediction;
}) {
  const [fuel, setFuel] = useState<FuelId>("gasoline");
  const [tank, setTank] = useState(15);
  const [level, setLevel] = useState(0.5);
  const [milesRaw, setMilesRaw] = useState("25");
  const [mpgRaw, setMpgRaw] = useState("28");

  const prediction = fuel === "gasoline" ? gasoline : diesel;
  const price = prediction.current;
  const projected = prediction.trend7d;
  const yearAgoPrice =
    prediction.vsYearAgoPct === null
      ? null
      : price / (1 + prediction.vsYearAgoPct / 100);

  const gallons = tank * (1 - level);
  const fillNow = gallons * price;
  const fillLater = gallons * projected;
  const waitDelta = fillNow - fillLater;
  const yearAgoFill = yearAgoPrice === null ? null : gallons * yearAgoPrice;

  const miles = numberOr(milesRaw, NaN);
  const mpg = numberOr(mpgRaw, NaN);
  const commuteOk =
    Number.isFinite(miles) &&
    Number.isFinite(mpg) &&
    miles >= 0 &&
    miles <= 500 &&
    mpg > 0 &&
    mpg <= 100;
  const monthlyGallons = commuteOk ? (miles / mpg) * 30 : null;
  const monthlyNow = monthlyGallons === null ? null : monthlyGallons * price;
  const monthlyThen =
    monthlyGallons === null || yearAgoPrice === null
      ? null
      : monthlyGallons * yearAgoPrice;

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <h2 className="text-base font-semibold text-text-primary">
        Fill-up &amp; commute calculator
      </h2>
      <p className="mt-0.5 text-xs text-text-faint">
        Uses the weekly New England average — estimates only, not financial advice.
      </p>

      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-medium text-text-muted">Fuel type</p>
            <div className="mt-1.5 flex gap-1.5">
              {FUEL_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFuel(option.id)}
                  aria-pressed={fuel === option.id}
                  className={
                    fuel === option.id
                      ? "rounded-xl border px-3.5 py-1.5 text-sm transition text-pill-active-text"
                      : "rounded-xl border px-3.5 py-1.5 text-sm transition text-pill-inactive hover:text-text-primary"
                  }
                  style={
                    fuel === option.id
                      ? {
                          borderColor: "var(--pill-active-bg)",
                          backgroundColor: "var(--pill-active-bg)",
                        }
                      : {
                          borderColor: "var(--border)",
                          backgroundColor: "var(--surface)",
                        }
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-text-muted">
              Tank size (gallons)
            </span>
            <select
              value={tank}
              onChange={(event) => setTank(Number(event.target.value))}
              className="mt-1.5 w-full rounded-xl border bg-surface-subtle px-3 py-2 text-sm text-text-primary"
              style={{ borderColor: "var(--input-border)" }}
            >
              {TANKS.map((gallons) => (
                <option key={gallons} value={gallons}>
                  {gallons} gallons
                </option>
              ))}
            </select>
          </label>

          <div>
            <p className="text-xs font-medium text-text-muted">Fuel in the tank</p>
            <div className="mt-1.5 flex gap-1.5">
              {LEVELS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setLevel(option.value)}
                  aria-pressed={level === option.value}
                  className={
                    level === option.value
                      ? "w-16 rounded-xl border px-3 py-1.5 text-sm transition text-pill-active-text"
                      : "w-16 rounded-xl border px-3 py-1.5 text-sm transition text-pill-inactive hover:text-text-primary"
                  }
                  style={
                    level === option.value
                      ? {
                          borderColor: "var(--pill-active-bg)",
                          backgroundColor: "var(--pill-active-bg)",
                        }
                      : {
                          borderColor: "var(--border)",
                          backgroundColor: "var(--surface)",
                        }
                  }
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-text-muted">
                Daily commute (mi)
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                max={500}
                value={milesRaw}
                onChange={(event) => setMilesRaw(event.target.value)}
                className="mt-1.5 w-full rounded-xl border bg-surface-subtle px-3 py-2 text-sm text-text-primary"
                style={{ borderColor: "var(--input-border)" }}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-text-muted">
                Vehicle MPG
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={1}
                max={100}
                value={mpgRaw}
                onChange={(event) => setMpgRaw(event.target.value)}
                className="mt-1.5 w-full rounded-xl border bg-surface-subtle px-3 py-2 text-sm text-text-primary"
                style={{ borderColor: "var(--input-border)" }}
              />
            </label>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-text-muted">
            Your estimate · {gallons.toFixed(1)} gal needed
          </p>
          <div className="mt-1.5">
            <Row
              label="Fill up today"
              value={usd(fillNow)}
              hint={`${usd(price, 3)}/gal`}
            />
            <Row
              label="If you wait one week"
              value={usd(fillLater)}
              hint={`${usd(projected, 3)}/gal`}
            />
            <Row
              label={waitDelta >= 0 ? "Saved by waiting" : "Extra cost of waiting"}
              value={usd(Math.abs(waitDelta))}
            />
            <Row
              label="Same fill a year ago"
              value={yearAgoFill === null ? "—" : usd(yearAgoFill)}
              hint={yearAgoPrice === null ? undefined : `${usd(yearAgoPrice, 3)}/gal`}
            />
            <Row
              label="Monthly commute cost"
              value={monthlyNow === null ? "—" : usd(monthlyNow)}
              hint={commuteOk ? `${miles} mi/day at ${mpg} mpg` : "enter miles and mpg"}
            />
            <Row
              label="Monthly commute a year ago"
              value={monthlyThen === null ? "—" : usd(monthlyThen)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
