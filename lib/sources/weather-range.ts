import type { WeatherSnapshot } from "@/lib/types";
import { NH_TOWNS, DEFAULT_TOWN_ID } from "@/lib/config";
import weatherFixture from "@/fixtures/weather.json";
import weatherTownsFixture from "@/fixtures/weather-towns.json";

export type StatewideRange = {
  min: number;
  max: number;
  minTown: string;
  maxTown: string;
};

/** Fetch every committed town fixture and compute the temperature spread. */
export function getStatewideRange(): StatewideRange {
  const fixtures: Record<string, WeatherSnapshot> = {
    [DEFAULT_TOWN_ID]: weatherFixture as WeatherSnapshot,
    ...(weatherTownsFixture as Record<string, WeatherSnapshot>),
  };

  let min = Infinity;
  let max = -Infinity;
  let minTown = "";
  let maxTown = "";

  for (const town of NH_TOWNS) {
    const snap = fixtures[town.id];
    if (!snap) continue;
    const t = snap.currentTempF;
    if (t < min) { min = t; minTown = town.shortLabel; }
    if (t > max) { max = t; maxTown = town.shortLabel; }
  }

  return { min, max, minTown, maxTown };
}

export type Briefing = {
  intro: string;
  fuelLine: string;
  weatherLine: string;
  marketLine: string;
};

export function buildBriefing(
  gasoline: { current: number; changePct7d: number; verdict: string; headline: string; detail: string },
  diesel: { current: number; changePct7d: number; verdict: string; headline: string; detail: string },
  weather: { currentTempF: number; location: string },
  range: StatewideRange,
  topStock: { symbol: string; price: number; changePct: number } | null,
): Briefing {
  const gTrend = gasoline.changePct7d >= 0 ? "up" : "down";
  const dTrend = diesel.changePct7d >= 0 ? "up" : "down";

  const intro = "Good morning, New Hampshire.";

  let fuelLine: string;
  if (gasoline.verdict === "good" && diesel.verdict === "good") {
    fuelLine = `Both gasoline (${gasoline.current.toFixed(3)}/gal) and diesel (${diesel.current.toFixed(3)}/gal) are below their averages — a solid time to fill up across the board.`;
  } else if (gasoline.verdict === "good") {
    fuelLine = `Gasoline is at ${gasoline.current.toFixed(3)}/gal (${gasoline.detail}), while diesel is ${diesel.detail.toLowerCase()} at ${diesel.current.toFixed(3)}/gal.`;
  } else if (diesel.verdict === "good") {
    fuelLine = `Diesel is at ${diesel.current.toFixed(3)}/gal (${diesel.detail}), while gasoline is ${gasoline.detail.toLowerCase()} at ${gasoline.current.toFixed(3)}/gal.`;
  } else {
    fuelLine = `Gasoline is ${gasoline.detail.toLowerCase()} at ${gasoline.current.toFixed(3)}/gal; diesel is ${diesel.detail.toLowerCase()} at ${diesel.current.toFixed(3)}/gal.`;
  }

  const spread = range.max - range.min;
  let weatherLine: string;
  if (spread <= 3) {
    weatherLine = `Across New Hampshire it's a uniform ${weather.currentTempF}° — ${weather.location} reads ${weather.currentTempF}° right now.`;
  } else {
    weatherLine = `Statewide temperatures range from ${range.min}° in ${range.minTown} to ${range.max}° in ${range.maxTown} — a ${spread}-degree spread across the state.`;
  }

  let marketLine: string;
  if (topStock) {
    const direction = topStock.changePct >= 0 ? "up" : "down";
    marketLine = `${topStock.symbol} closed at ${topStock.price.toFixed(2)}, ${direction} ${Math.abs(topStock.changePct).toFixed(2)}%.`;
  } else {
    marketLine = "Market data is loading.";
  }

  return { intro, fuelLine, weatherLine, marketLine };
}