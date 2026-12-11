import type { Verdict } from "@/lib/types";

export function VerdictBadge({
  verdict,
  label,
}: {
  verdict: Verdict;
  label: string;
}) {
  return (
    <span
      className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium"
      style={
        verdict === "good"
          ? {
              borderColor: "var(--up-bg)",
              backgroundColor: "var(--up-bg)",
              color: "var(--up-color)",
            }
          : verdict === "wait"
            ? {
                borderColor: "var(--amber-bg)",
                backgroundColor: "var(--amber-bg)",
                color: "var(--amber-text)",
              }
            : {
                borderColor: "var(--border)",
                backgroundColor: "var(--bg-subtle)",
                color: "var(--text-secondary)",
              }
      }
    >
      {label}
    </span>
  );
}
