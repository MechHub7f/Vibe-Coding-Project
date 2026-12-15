import type { FuelSnapshot } from "@/lib/types";

type CsvRow = {
  date: string;
  product: string;
  value: number;
};

/**
 * Serialise a fuel snapshot as tidy (long) CSV: one row per dated point of
 * either series, with metadata comment lines above the header. Dates are
 * sorted ascending, then product id, so the output is deterministic.
 */
export function fuelToCsv(snapshot: FuelSnapshot): string {
  const rows: CsvRow[] = [snapshot.gasoline, snapshot.diesel]
    .flatMap((series) =>
      series.points.map((point) => ({
        date: point.date,
        product: series.id,
        value: point.value,
      })),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.product.localeCompare(b.product),
    );

  const lines = [
    `# ${snapshot.source}`,
    `# retrieved: ${snapshot.retrievedAt}`,
    `# sample-data: ${snapshot.isSample === true ? "yes" : "no"}`,
    "date,product,price",
    ...rows.map((row) => `${row.date},${row.product},${row.value.toFixed(3)}`),
  ];

  return lines.join("\n") + "\n";
}
