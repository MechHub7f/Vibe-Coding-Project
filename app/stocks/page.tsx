import type { Metadata } from "next";
import Link from "next/link";
import { StockRow } from "@/components/StockRow";
import { StockStatus } from "@/components/StockStatus";
import { getSession } from "@/lib/session";
import { FEATURED_COUNT, getStocksSnapshot } from "@/lib/sources/stocks";

export const metadata: Metadata = { title: "Stocks" };
export const dynamic = "force-dynamic";

export default async function StocksPage() {
  const stocks = await getStocksSnapshot();
  const session = getSession();
  const watchlist =
    session.kind === "guest" ? "Curated guest watchlist" : "Your watchlist";
  const shown = stocks.quotes.slice(0, FEATURED_COUNT);
  const hiddenCount = stocks.quotes.length - shown.length;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Stocks</h1>
        <p className="mt-2 text-slate-600">
          {watchlist}, largest companies first. Signing in (coming in v2) will
          let you choose your own tickers.
        </p>
      </header>

      <StockStatus snapshot={stocks} />

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {shown.map((quote, index) => (
          <StockRow key={quote.symbol} quote={quote} rank={index + 1} />
        ))}
      </section>

      {hiddenCount > 0 ? (
        <Link
          href="/stocks/more"
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
        >
          View all {stocks.quotes.length} tracked stocks →
        </Link>
      ) : null}
    </div>
  );
}
