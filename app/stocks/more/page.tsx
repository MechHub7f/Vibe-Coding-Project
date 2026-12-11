import type { Metadata } from "next";
import Link from "next/link";
import { StockRow } from "@/components/StockRow";
import { StockStatus } from "@/components/StockStatus";
import { getStocksSnapshot } from "@/lib/sources/stocks";
import type { StockQuote } from "@/lib/types";

export const metadata: Metadata = { title: "All Stocks" };
export const dynamic = "force-dynamic";

function bySize(a: StockQuote, b: StockQuote) {
  return (a.rank ?? 0) - (b.rank ?? 0);
}

export default async function AllStocksPage() {
  const stocks = await getStocksSnapshot();
  const quotes = [...stocks.quotes].sort(bySize);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">All stocks</h1>
        <p className="mt-2 text-slate-600">
          The full tracked list, largest companies first.
        </p>
      </header>

      <StockStatus snapshot={stocks} />

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {quotes.map((quote) => (
          <StockRow key={quote.symbol} quote={quote} />
        ))}
      </section>

      <Link
        href="/stocks"
        className="inline-flex items-center text-sm font-medium text-slate-600 transition hover:text-slate-900"
      >
        ← Back to featured stocks
      </Link>
    </div>
  );
}
