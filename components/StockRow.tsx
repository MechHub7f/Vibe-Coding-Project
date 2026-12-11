import { Sparkline } from "@/components/Sparkline";
import { pct, usd } from "@/lib/format";
import type { StockQuote } from "@/lib/types";

export function StockRow({ quote, rank }: { quote: StockQuote; rank: number }) {
  const up = quote.changePct >= 0;
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-border-subtle px-4 py-3 last:border-0 sm:grid-cols-[auto_1fr_auto_120px]">
      <span className="w-6 text-right text-xs tabular-nums text-text-faint">
        {rank}
      </span>
      <div>
        <p className="font-medium text-text-primary">{quote.symbol}</p>
        <p className="text-xs text-text-muted">
          {quote.name} · {quote.category}
        </p>
      </div>
      <div className="text-right">
        <p className="font-medium text-text-primary">{usd(quote.price)}</p>
        <p className={`text-xs ${up ? "text-up" : "text-down"}`}>
          {pct(quote.changePct, 2)}
        </p>
      </div>
      <div className="hidden sm:block">
        <Sparkline
          data={quote.points}
          color={up ? "var(--up-color)" : "var(--down-color)"}
        />
      </div>
    </div>
  );
}
