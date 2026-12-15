/** One point in a dated series. Dates are ISO `YYYY-MM-DD`. */
export type SeriesPoint = {
  date: string;
  value: number;
};

export type FuelId = "gasoline" | "diesel";

export type FuelSeries = {
  id: FuelId;
  label: string;
  region: string;
  unit: string;
  /** Ascending by date, weekly. */
  points: SeriesPoint[];
};

export type FuelSnapshot = {
  gasoline: FuelSeries;
  diesel: FuelSeries;
  source: string;
  retrievedAt: string;
  /** True when this snapshot is committed fixture data rather than a live provider feed. */
  isSample?: boolean;
};

export type Verdict = "good" | "wait" | "neutral";

export type FuelPrediction = {
  current: number;
  changePct7d: number;
  /** Two-week change; a less noisy momentum read than week-over-week. */
  changePct2w: number;
  avg4w: number;
  vsAvg4wPct: number;
  /** Null when the series is shorter than 12 weeks. */
  avg12w: number | null;
  vsAvg12wPct: number | null;
  vsYearAgoPct: number | null;
  /** Projected price one week ahead. */
  trend7d: number;
  trendPct7d: number;
  /** Standard deviation of weekly % changes over the last 8 weeks. */
  volatility: number;
  verdict: Verdict;
  confidence: "low" | "medium" | "high";
  headline: string;
  detail: string;
};

export type WeatherDay = {
  date: string;
  minF: number;
  maxF: number;
  precipProb: number;
  /** Raw WMO weather code for the day. */
  weatherCode?: number;
  /** Maximum wind speed in mph. */
  windSpeed?: number;
  /** Dominant wind direction in degrees (0=N, 90=E, etc.). */
  windDir?: number;
};

export type WeatherSnapshot = {
  location: string;
  currentTempF: number;
  currentCondition: string;
  /** Raw WMO weather code (0–99) for emoji icon rendering. Undefined in older fixtures. */
  weatherCode?: number;
  days: WeatherDay[];
  /** Weather alerts for the area (Open-Meteo keyless alerts). */
  alerts?: WeatherAlert[];
  source: string;
  retrievedAt: string;
};

export type WeatherAlert = {
  event: string;
  headline: string;
  severity: "warning" | "watch" | "advisory";
  start: string;
  end: string;
  description: string;
};

export type NewsArticle = {
  title: string;
  source: string;
  /** Link to full article. */
  url: string;
  /** When the article was published, ISO string. */
  publishedAt: string;
  /** Category: "nh", "us", or "global". */
  category: string;
};

export type NewsSnapshot = {
  articles: NewsArticle[];
  retrievedAt: string;
};

export type StockQuote = {
  symbol: string;
  name: string;
  price: number;
  changePct: number;
  /** Ascending by date, daily. */
  points: SeriesPoint[];
  /** Short sector label, e.g. "Technology" or "Energy". */
  category: string;
};

export type StocksSnapshot = {
  quotes: StockQuote[];
  source: string;
  retrievedAt: string;
};
