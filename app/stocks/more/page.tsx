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

  const sectors = [
    ...new Set(stocks.quotes.map((quote) => quote.category)),
  ];
  const active = sector && sectors.includes(sector) ? sector : ALL;
  const shown =
    active === ALL
      ? stocks.quotes
      : stocks.quotes.filter((quote) => quote.category === active);

  const rankOf = new Map(
    stocks.quotes.map((quote, index) => [quote.symbol, index + 1]),
  );

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium tracking-wide text-text-muted uppercase">
        All tracked stocks · largest companies first
      </p>

      <StockStatus snapshot={stocks} />

      <div className="flex flex-wrap gap-1.5">
        {[ALL, ...sectors].map((option) => (
          <Link
            key={option}
            href={`/stocks/more?sector=${encodeURIComponent(option)}`}
            aria-current={option === active ? "true" : undefined}
            className="rounded-full border px-3 py-1 text-sm transition"
            style={
              option === active
                ? {
                    borderColor: "var(--pill-active-bg)",
                    backgroundColor: "var(--pill-active-bg)",
                    color: "var(--pill-active-text)",
                  }
                : {
                    borderColor: "var(--border)",
                    backgroundColor: "var(--surface)",
                    color: "var(--text-muted)",
                  }
            }
          >
            {option}
          </Link>
        ))}
      </div>

      <p className="text-xs text-text-faint">
        Showing {shown.length} of {stocks.quotes.length} tracked stocks.
      </p>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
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
        className="inline-flex items-center text-sm font-medium text-text-secondary transition hover:text-text-primary"
      >
        ← Back to featured stocks
      </Link>
    </div>
  );
}
