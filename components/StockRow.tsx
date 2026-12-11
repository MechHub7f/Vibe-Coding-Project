import { Sparkline } from "@/components/Sparkline";
import { pct, usd } from "@/lib/format";
import type { StockQuote } from "@/lib/types";

export function StockRow({ quote }: { quote: StockQuote }) {
  const up = quote.changePct >= 0;
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-slate-100 px-4 py-3 last:border-0 sm:grid-cols-[auto_1fr_auto_120px]">
      <span className="w-6 text-right text-xs tabular-nums text-slate-400">
        {quote.rank ?? ""}
      </span>
      <div>
        <p className="font-medium">{quote.symbol}</p>
        <p className="text-xs text-slate-500">
          {quote.name}
          {quote.category ? ` · ${quote.category}` : ""}
        </p>
      </div>
      <div className="text-right">
        <p className="font-medium">{usd(quote.price)}</p>
        <p className={`text-xs ${up ? "text-emerald-700" : "text-rose-600"}`}>
          {pct(quote.changePct, 2)}
        </p>
      </div>
      <div className="hidden sm:block">
        <Sparkline data={quote.points} color={up ? "#047857" : "#be123c"} />
      </div>
    </div>
  );
}
