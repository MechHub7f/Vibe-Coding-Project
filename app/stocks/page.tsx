import type { Metadata } from "next";
import Link from "next/link";
import { StockRow } from "@/components/StockRow";
import { StockStatus } from "@/components/StockStatus";
import { getSession } from "@/lib/session";
import { getStocksSnapshot } from "@/lib/sources/stocks";

export const metadata: Metadata = { title: "Stocks" };
export const dynamic = "force-dynamic";

export default async function StocksPage() {
  const stocks = await getStocksSnapshot();
  const session = getSession();
  const watchlist =
    session.kind === "guest" ? "All 20 tracked stocks" : "Your watchlist";

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium tracking-wide text-text-muted uppercase">
        {watchlist}
      </p>

      <StockStatus snapshot={stocks} />

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        {stocks.quotes.map((quote, index) => (
          <StockRow key={quote.symbol} quote={quote} rank={index + 1} />
        ))}
      </section>
    </div>
  );
}