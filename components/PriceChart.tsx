"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { pct, shortDate, usd } from "@/lib/format";
import type { SeriesPoint } from "@/lib/types";

type Props = {
  data: SeriesPoint[];
  color?: string;
  height?: number;
};

const RANGES = [
  { weeks: 4, label: "1M" },
  { weeks: 12, label: "3M" },
  { weeks: 26, label: "6M" },
  { weeks: 52, label: "1Y" },
  { weeks: 0, label: "All" },
];

/** Read a CSS variable from the document root. */
function readVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim() || fallback
  );
}

/** Monitor `data-theme` on `<html>` so the chart re-reads colours on switch. */
function useThemeColors() {
  const [grid, setGrid] = useState("#e2e8f0");
  const [tick, setTick] = useState("#64748b");
  const [tooltipBg, setTooltipBg] = useState("#ffffff");
  const [tooltipText, setTooltipText] = useState("#0f172a");
  const [tooltipBorder, setTooltipBorder] = useState("#e2e8f0");

  useEffect(() => {
    const sync = () => {
      setGrid(readVar("--chart-grid", "#e2e8f0"));
      setTick(readVar("--chart-tick", "#64748b"));
      setTooltipBg(readVar("--bg-card", "#ffffff"));
      setTooltipText(readVar("--text", "#0f172a"));
      setTooltipBorder(readVar("--border", "#e2e8f0"));
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  return { grid, tick, tooltipBg, tooltipText, tooltipBorder };
}

export function PriceChart({ data, color = "var(--chart-accent)", height = 220 }: Props) {
  const [weeks, setWeeks] = useState(0);
  const visible = weeks === 0 ? data : data.slice(-weeks);
  const tc = useThemeColors();

  const first = visible[0]?.value;
  const last = visible.at(-1)?.value;
  const change =
    first && first !== 0 && last !== undefined
      ? ((last - first) / first) * 100
      : null;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {RANGES.map((range) => (
            <button
              key={range.label}
              type="button"
              onClick={() => setWeeks(range.weeks)}
              aria-pressed={weeks === range.weeks}
              className="rounded-lg border px-2 py-1 text-xs transition"
              style={
                weeks === range.weeks
                  ? {
                      borderColor: "var(--pill-active-bg)",
                      backgroundColor: "var(--pill-active-bg)",
                      color: "var(--pill-active-text)",
                    }
                  : {
                      borderColor: "var(--border)",
                      backgroundColor: "var(--surface)",
                      color: "var(--text-muted)",
                    }
              }
            >
              {range.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-text-faint">
          {visible.length} weeks ·{" "}
          {change === null ? "—" : (
            <span className={change >= 0 ? "text-down" : "text-up"}>
              {pct(change, 2)}
            </span>
          )}
        </p>
      </div>

      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={visible}
            margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={tc.grid}
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tickFormatter={shortDate}
              tick={{ fontSize: 12, fill: tc.tick }}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
            />
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fontSize: 12, fill: tc.tick }}
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(value) => usd(Number(value), 2)}
            />
            <Tooltip
              labelFormatter={(label) => shortDate(String(label))}
              formatter={(value) => usd(Number(value), 3)}
              contentStyle={{
                borderRadius: 8,
                border: `1px solid ${tc.tooltipBorder}`,
                fontSize: 12,
                backgroundColor: tc.tooltipBg,
                color: tc.tooltipText,
              }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
