import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <p className="text-[8rem] font-bold tracking-tight text-surface-subtle">
        404
      </p>
      <h1 className="mt-2 text-xl font-semibold text-text-primary">
        That road doesn&apos;t run through New Hampshire
      </h1>
      <p className="mt-2 max-w-md text-sm text-text-muted">
        The page you&apos;re looking for isn&apos;t on our map. It may have been
        moved or never existed — head back to the dashboard.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-text-secondary transition hover:border-border-hover hover:text-text-primary"
      >
        ← Back to dashboard
      </Link>
    </div>
  );
}