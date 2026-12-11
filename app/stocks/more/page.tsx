import type { Metadata } from "next";
import Link from "next/link";
import { StockRow } from "@/components/StockRow";
import { StockStatus } from "@/components/StockStatus";
import { getStocksSnapshot } from "@/lib/sources/stocks";

export const metadata: Metadata = { title: "All Stocks" };
export const dynamic = "force-dynamic";

const ALL = "All";

export default async function AllStocksPage({
  searchParams,
}: {
  searchParams: Promise<{ sector?: string }>;
}) {
  const { sector } = await searchParams;
  const stocks = await getStocksSnapshot();

  // Fixture order is the size ranking, so sectors appear largest-first.
  const sectors = [
    ...new Set(stocks.quotes.map((quote) => quote.category)),
  ];
  const active = sector && sectors.includes(sector) ? sector : ALL;
  const shown =
    active === ALL
      ? stocks.quotes
      : stocks.quotes.filter((quote) => quote.category === active);

  // Row numbers stay the global size rank even when a sector is filtered.
  const rankOf = new Map(
    stocks.quotes.map((quote, index) => [quote.symbol, index + 1]),
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">All stocks</h1>
        <p className="mt-2 text-slate-600">
          The full tracked list, largest companies first.
        </p>
      </header>

      <StockStatus snapshot={stocks} />

      <div className="flex flex-wrap gap-2">
        {[ALL, ...sectors].map((option) => (
          <Link
            key={option}
            href={`/stocks/more?sector=${encodeURIComponent(option)}`}
            aria-current={option === active ? "true" : undefined}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              option === active
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-900"
            }`}
          >
            {option}
          </Link>
        ))}
      </div>

      <p className="text-xs text-slate-500">
        Showing {shown.length} of {stocks.quotes.length} tracked stocks.
      </p>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {shown.map((quote) => (
          <StockRow
            key={quote.symbol}
            quote={quote}
            rank={rankOf.get(quote.symbol) ?? 1}
          />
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
