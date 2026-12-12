/**
 * Weather icons mapped from Open-Meteo WMO weather codes.
 * Uses emoji — zero dependencies, works in all modern browsers.
 */
export const WMO_ICONS: Record<number, string> = {
  0: "☀️",
  1: "⛅",
  2: "⛅",
  3: "☁️",
  45: "🌫",
  48: "🌫",
  51: "🌦",
  53: "🌦",
  55: "🌦",
  56: "🌧",
  57: "🌧",
  61: "🌧",
  63: "🌧",
  65: "🌧",
  66: "🌧",
  67: "🌧",
  71: "🌨",
  73: "🌨",
  75: "🌨",
  77: "🌨",
  80: "🌦",
  81: "🌦",
  82: "🌦",
  85: "🌨",
  86: "🌨",
  95: "⛈",
  96: "⛈",
  99: "⛈",
};

export const WMO_LABELS: Record<number, string> = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Freezing fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

/** Human-readable label, falling back to "Mixed conditions". */
export function codeLabel(code: number | undefined): string {
  if (code === undefined) return "Mixed conditions";
  return WMO_LABELS[code] ?? "Mixed conditions";
}

/** Emoji icon, falling back to a generic partly-cloudy. */
export function codeIcon(code: number | undefined): string {
  if (code === undefined) return "⛅";
  return WMO_ICONS[code] ?? "⛅";
}