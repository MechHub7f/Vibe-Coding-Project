import { shortDate } from "@/lib/format";
import { isSampleSource } from "@/lib/sources/stocks";
import type { StocksSnapshot } from "@/lib/types";

/** Shared data-status banner and source line for the stock views. */
export function StockStatus({ snapshot }: { snapshot: StocksSnapshot }) {
  const isSample = isSampleSource(snapshot.source);
  const lastPoint =
    snapshot.quotes[0]?.points.at(-1)?.date ?? snapshot.retrievedAt;

  return (
    <>
      <p className="rounded-xl border border-amber-100 bg-amber-50/70 px-4 py-2.5 text-sm text-amber-800">
        {isSample
          ? "Sample data for demonstration — not live market quotes."
          : "Delayed daily closes for context only — not live market quotes."}
      </p>
      <p className="text-xs text-slate-400">
        Source: {snapshot.source} · last close {shortDate(lastPoint)}. For
        context only — not financial advice.
      </p>
    </>
  );
}
