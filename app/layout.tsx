import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { NavLinks } from "@/components/NavLinks";
import { ThemePicker } from "@/components/ThemePicker";
import { APP_NAME } from "@/lib/config";
import { getStocksSnapshot, isSampleSource } from "@/lib/sources/stocks";
import { COOKIE_NAME } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "New England (PADD 1A) fuel prices, weather, and markets for New Hampshire.",
};

/**
 * The footer labels the stock source, which is read at request time. Keeping
 * the layout dynamic stops a build from baking one label into `/_not-found`.
 */
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const stocks = await getStocksSnapshot();
  const stocksSample = isSampleSource(stocks.source);
  const theme = (await cookies()).get(COOKIE_NAME)?.value ?? "";

  return (
    <html lang="en" {...(theme ? { "data-theme": theme } : {})}>
      <body className="flex min-h-screen flex-col">
        <header
          className="sticky top-0 z-20 border-b backdrop-blur"
          style={{
            borderColor: "var(--nav-border)",
            backgroundColor: "var(--nav-bg)",
          }}
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span
                aria-hidden
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "var(--accent)" }}
              />
              <span className="text-[15px] font-semibold tracking-tight text-text-primary">
                {APP_NAME}
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <NavLinks />
              <ThemePicker current={theme} />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">
          {children}
        </main>

        <footer
          className="border-t text-xs"
          style={{
            borderColor: "var(--footer-border)",
            backgroundColor: "var(--footer-bg)",
          }}
        >
          <div className="mx-auto max-w-5xl space-y-1.5 px-4 py-6 text-text-muted">
            <p>
              Guest mode · New Hampshire focus · Pump fuel prices are New England
              (PADD 1A) regional averages.
            </p>
            <p>
              Informational only and may be delayed. Signals are short-term
              heuristics, not guarantees. Not financial or investment advice.
            </p>
            <p>
              Fuel:{" "}
              <a
                href="https://www.eia.gov/"
                className="underline hover:text-text-secondary"
                target="_blank"
                rel="noreferrer"
              >
                EIA
              </a>{" "}
              · Weather:{" "}
              <a
                href="https://open-meteo.com/"
                className="underline hover:text-text-secondary"
                target="_blank"
                rel="noreferrer"
              >
                Open-Meteo
              </a>{" "}
              (
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                className="underline hover:text-text-secondary"
                target="_blank"
                rel="noreferrer"
              >
                CC BY 4.0
              </a>
              ; values rounded) · Stocks:{" "}
              {stocksSample ? (
                "sample data."
              ) : (
                <>
                  <a
                    href="https://twelvedata.com/"
                    className="underline hover:text-text-secondary"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Twelve Data
                  </a>{" "}
                  (delayed).
                </>
              )}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
