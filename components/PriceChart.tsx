"use client";

import { useState } from "react";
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

/** `weeks === 0` means the full series. */
const RANGES = [
  { weeks: 4, label: "1M" },
  { weeks: 12, label: "3M" },
  { weeks: 26, label: "6M" },
  { weeks: 52, label: "1Y" },
  { weeks: 0, label: "All" },
];

export function PriceChart({ data, color = "#0f766e", height = 220 }: Props) {
  const [weeks, setWeeks] = useState(0);
  const visible = weeks === 0 ? data : data.slice(-weeks);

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
              className={`rounded-lg border px-2 py-1 text-xs transition ${
                weeks === range.weeks
                  ? "border-slate-800 bg-slate-800 text-white"
                  : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700"
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400">
          {visible.length} weeks ·{" "}
          {change === null ? "—" : (
            <span className={change >= 0 ? "text-rose-600" : "text-emerald-700"}>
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
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={shortDate}
              tick={{ fontSize: 12, fill: "#64748b" }}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
            />
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fontSize: 12, fill: "#64748b" }}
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
                border: "1px solid #e2e8f0",
                fontSize: 12,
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
