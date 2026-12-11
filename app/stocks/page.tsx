import type { Metadata } from "next";
import Link from "next/link";
import { StockRow } from "@/components/StockRow";
import { StockStatus } from "@/components/StockStatus";
import { getSession } from "@/lib/session";
import { getStocksSnapshot } from "@/lib/sources/stocks";
import type { StockQuote } from "@/lib/types";

export const metadata: Metadata = { title: "Stocks" };
export const dynamic = "force-dynamic";

function bySize(a: StockQuote, b: StockQuote) {
  return (a.rank ?? 0) - (b.rank ?? 0);
}

export default async function StocksPage() {
  const stocks = await getStocksSnapshot();
  const session = getSession();
  const watchlist =
    session.kind === "guest" ? "Curated guest watchlist" : "Your watchlist";
  const featured = stocks.quotes.filter((quote) => quote.featured);
  const shown = (featured.length > 0 ? featured : stocks.quotes).sort(bySize);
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
        {shown.map((quote) => (
          <StockRow key={quote.symbol} quote={quote} />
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
