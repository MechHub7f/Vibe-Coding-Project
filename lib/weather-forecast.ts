import type { WeatherDay, WeatherSnapshot } from "@/lib/types";
import { codeIcon, codeLabel } from "@/lib/weather-icons";
import { shortDate, weekday } from "@/lib/format";

const WIND_DIRECTIONS = [
  { min: 337.5, label: "N" },
  { min: 292.5, label: "NW" },
  { min: 247.5, label: "W" },
  { min: 202.5, label: "SW" },
  { min: 157.5, label: "S" },
  { min: 112.5, label: "SE" },
  { min: 67.5, label: "E" },
  { min: 22.5, label: "NE" },
];

function windDirLabel(degrees: number | undefined): string {
  if (degrees === undefined) return "variable";
  const dir = WIND_DIRECTIONS.find((d) => degrees >= d.min || d.label === "N");
  return dir?.label ?? "N";
}

function windDesc(speed: number | undefined): string {
  if (speed === undefined || speed === 0) return "calm";
  if (speed <= 5) return "light";
  if (speed <= 12) return "breezy";
  if (speed <= 20) return "gusty";
  return "strong";
}

function precipDesc(prob: number): string {
  if (prob === 0) return "";
  if (prob <= 20) return "slight chance";
  if (prob <= 50) return "chance";
  if (prob <= 80) return "likely";
  return "";
}

const PRECIP_LABELS: Record<number, string> = {
  0: "Clear",
  1: "mostly clear",
  2: "partly cloudy",
  3: "overcast",
  45: "foggy",
  48: "freezing fog",
  51: "drizzle",
  53: "drizzle",
  55: "heavy drizzle",
  56: "freezing drizzle",
  57: "freezing drizzle",
  61: "rain",
  63: "rain",
  65: "heavy rain",
  66: "freezing rain",
  67: "freezing rain",
  71: "snow",
  73: "snow",
  75: "heavy snow",
  77: "snow grains",
  80: "rain showers",
  81: "rain showers",
  82: "heavy rain",
  85: "snow showers",
  86: "heavy snow",
  95: "thunderstorms",
  96: "thunderstorms",
  99: "thunderstorms",
};

function conditionDesc(code: number | undefined, precipProb: number): string {
  if (code === undefined) return "";
  const label = PRECIP_LABELS[code];
  if (!label) return "";
  // For non-precipitation codes like clear/cloudy, use them directly.
  if (code <= 3 || code === 45 || code === 48) return label;
  // For precipitation, add intensity qualifier from precip probability.
  const qualifier = precipDesc(precipProb);
  return qualifier ? `${qualifier} of ${label}` : label;
}

export type DayCard = {
  date: string;
  label: string;
  shortDay: string;
  icon: string;
  maxF: number;
  minF: number;
  precipProb: number;
  description: string;
  windDescription: string;
};

export function buildDayCards(days: WeatherDay[]): DayCard[] {
  return days.map((day, idx) => {
    const code = day.weatherCode;
    const cond = conditionDesc(code, day.precipProb);
    const wind = day.windSpeed !== undefined
      ? `${windDesc(day.windSpeed)} ${windDirLabel(day.windDir)}`
      : "";

    const parts = [];
    if (cond) parts.push(cond);
    if (wind) parts.push(wind);
    if (day.precipProb > 0) parts.push(`${day.precipProb}% precip`);
    if (day.precipProb === 0) parts.push("no precipitation expected");

    return {
      date: day.date,
      label: idx === 0 ? "Today" : idx === 1 ? "Tomorrow" : weekday(day.date),
      shortDay: idx === 0 ? "Now" : weekday(day.date),
      icon: codeIcon(code ?? 0),
      maxF: day.maxF,
      minF: day.minF,
      precipProb: day.precipProb,
      description: parts.join(" · "),
      windDescription: wind,
    };
  });
}