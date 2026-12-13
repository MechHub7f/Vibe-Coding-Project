import { pct, usd } from "@/lib/format";
import type { SeriesPoint } from "@/lib/types";

export function FuelHistory({
  points,
  label,
  color,
}: {
  points: SeriesPoint[];
  label: string;
  color: string;
}) {
  const last8 = points.slice(-8);
  const changes = last8.map((point, idx) => {
    if (idx === 0) return null;
    const prev = last8[idx - 1].value;
    return prev === 0 ? 0 : ((point.value - prev) / prev) * 100;
  });

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
        {label} · Recent prices
      </h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border-subtle text-text-faint">
              <th className="pb-2 pr-3 text-left font-medium">Date</th>
              <th className="pb-2 pr-3 text-right font-medium">Price</th>
              <th className="pb-2 text-right font-medium">Change</th>
            </tr>
          </thead>
          <tbody>
            {last8.map((point, idx) => {
              const change = changes[idx];
              return (
                <tr
                  key={point.date}
                  className="border-b border-border-subtle last:border-0"
                >
                  <td className="py-1.5 pr-3 text-text-secondary">{point.date}</td>
                  <td className="py-1.5 pr-3 text-right font-medium text-text-primary tabular-nums">
                    {usd(point.value, 3)}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">
                    {change === null ? (
                      <span className="text-text-faint">—</span>
                    ) : (
                      <span
                        className={
                          change >= 0 ? "text-down" : "text-up"
                        }
                      >
                        {pct(change, 2)}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}