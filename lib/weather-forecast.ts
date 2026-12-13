import type { WeatherDay } from "@/lib/types";
import { codeIcon } from "@/lib/weather-icons";
import { weekday } from "@/lib/format";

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
  if (speed <= 5) return "Light";
  if (speed <= 12) return "A light breeze";
  if (speed <= 20) return "Gusty";
  return "Strong";
}

const SKY_LABELS: Record<number, string> = {
  0: "Sunny and clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Freezing fog",
  51: "Drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy rain",
  85: "Snow showers",
  86: "Heavy snow",
  95: "Thunderstorms",
  96: "Thunderstorms",
  99: "Thunderstorms",
};

const PRECIP_NOUNS: Record<number, string> = {
  0: "",
  1: "",
  2: "",
  3: "",
  45: "",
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
  82: "heavy showers",
  85: "snow showers",
  86: "heavy snow",
  95: "thunderstorms",
  96: "thunderstorms",
  99: "thunderstorms",
};

function buildDescription(code: number | undefined, precipProb: number, maxF: number, minF: number, windSpeed?: number, windDir?: number): string {
  const sky = code !== undefined ? SKY_LABELS[code] : "Mixed conditions";
  const noun = code !== undefined ? PRECIP_NOUNS[code] : "";

  const parts: string[] = [];

  // Sky / condition opening sentence
  if (code === 0) {
    parts.push(`Sunny and clear today with a high of ${maxF}° and a low of ${minF}°.`);
  } else if (code !== undefined && code <= 3) {
    parts.push(`${sky} skies today with a high of ${maxF}° and a low of ${minF}°.`);
  } else if (code !== undefined && code >= 95) {
    parts.push(`Thunderstorms are expected today with a high of ${maxF}° and a low of ${minF}°.`);
  } else if (noun) {
    if (precipProb >= 70) {
      parts.push(`${noun.charAt(0).toUpperCase() + noun.slice(1)} is likely today with a high of ${maxF}° and a low of ${minF}°.`);
    } else if (precipProb >= 30) {
      parts.push(`There is a chance of ${noun} today with a high of ${maxF}° and a low of ${minF}°.`);
    } else if (precipProb > 0) {
      parts.push(`A slight chance of ${noun} today with a high of ${maxF}° and a low of ${minF}°.`);
    } else {
      parts.push(`${sky} today with a high of ${maxF}° and a low of ${minF}°.`);
    }
  } else {
    parts.push(`${sky} today with a high of ${maxF}° and a low of ${minF}°.`);
  }

  // Wind sentence
  if (windSpeed !== undefined && windSpeed > 0) {
    const dir = windDirLabel(windDir);
    if (windSpeed <= 5) {
      parts.push(`${windDesc(windSpeed)} winds from the ${dir}.`);
    } else {
      parts.push(`Winds will be ${windDesc(windSpeed).toLowerCase()} from the ${dir} at ${windSpeed} mph.`);
    }
  }

  // Precipitation sentence
  if (precipProb > 0 && code !== undefined && code >= 51) {
    parts.push(`The chance of precipitation is ${precipProb}%.`);
  } else if (precipProb === 0 && code !== undefined && code >= 51) {
    // already covered by the chance phrasing above
  } else if (precipProb === 0) {
    parts.push(`No precipitation is expected.`);
  } else if (precipProb < 30) {
    parts.push(`A slight chance of precipitation at ${precipProb}%.`);
  } else if (precipProb < 70) {
    parts.push(`The chance of precipitation is ${precipProb}%.`);
  }

  return parts.join(" ");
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
    const description = buildDescription(code, day.precipProb, day.maxF, day.minF, day.windSpeed, day.windDir);

    return {
      date: day.date,
      label: idx === 0 ? "Today" : idx === 1 ? "Tomorrow" : weekday(day.date),
      shortDay: idx === 0 ? "Now" : weekday(day.date),
      icon: codeIcon(code ?? 0),
      maxF: day.maxF,
      minF: day.minF,
      precipProb: day.precipProb,
      description,
      windDescription: day.windSpeed !== undefined && day.windSpeed > 0
        ? `${windDesc(day.windSpeed)} ${windDirLabel(day.windDir)} at ${day.windSpeed} mph`
        : "",
    };
  });
}