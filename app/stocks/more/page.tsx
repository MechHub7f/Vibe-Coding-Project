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
      <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">
        All tracked stocks · largest companies first
      </p>

      <StockStatus snapshot={stocks} />

      <div className="flex flex-wrap gap-2">
        {[ALL, ...sectors].map((option) => (
          <Link
            key={option}
            href={`/stocks/more?sector=${encodeURIComponent(option)}`}
            aria-current={option === active ? "true" : undefined}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              option === active
                ? "border-slate-800 bg-slate-800 text-white"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700"
            }`}
          >
            {option}
          </Link>
        ))}
      </div>

      <p className="text-xs text-slate-400">
        Showing {shown.length} of {stocks.quotes.length} tracked stocks.
      </p>

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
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
        className="inline-flex items-center text-sm font-medium text-slate-600 transition hover:text-slate-800"
      >
        ← Back to featured stocks
      </Link>
    </div>
  );
}
