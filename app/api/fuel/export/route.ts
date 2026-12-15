import { NextResponse } from "next/server";
import { fuelToCsv } from "@/lib/export";
import { getFuelSnapshot } from "@/lib/sources/eia";

export const dynamic = "force-dynamic";

/**
 * GET /api/fuel/export — download the current fuel snapshot as CSV, or as
 * JSON with `?format=json`. Reuses the cached snapshot, so it has the same
 * fixture fallback as the page.
 */
export async function GET(request: Request): Promise<Response> {
  const snapshot = await getFuelSnapshot();

  if (new URL(request.url).searchParams.get("format") === "json") {
    return NextResponse.json(snapshot, {
      headers: {
        "Content-Disposition": 'attachment; filename="nh-fuel-prices.json"',
      },
    });
  }

  return new NextResponse(fuelToCsv(snapshot), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="nh-fuel-prices.csv"',
    },
  });
}
