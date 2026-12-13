"use client";

import { useState } from "react";
import type { NewsArticle } from "@/lib/types";

const TABS = [
  { key: "nh", label: "NH" },
  { key: "us", label: "USA" },
  { key: "global", label: "Global" },
] as const;

const SOURCE_LABELS: Record<string, string> = {
  nhpr: "NHPR",
  npr: "NPR",
  bbc: "BBC",
};

/** Tabbed breaking news card. Pure client — click a tab, see that category. */
export function NewsCard({ articles }: { articles: NewsArticle[] }) {
  const [active, setActive] = useState<string>("nh");
  const filtered = articles.filter((a) => a.category === active);

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-medium tracking-wide text-text-muted uppercase">
          Breaking News
        </h2>
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActive(tab.key)}
              className={
                active === tab.key
                  ? "rounded-full px-2.5 py-0.5 text-xs font-medium text-pill-active-text"
                  : "rounded-full px-2.5 py-0.5 text-xs text-text-muted hover:text-text-secondary"
              }
              style={
                active === tab.key
                  ? { backgroundColor: "var(--pill-active-bg)" }
                  : undefined
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-3 space-y-2.5">
        {filtered.slice(0, 5).map((article, idx) => (
          <li key={`${article.source}-${idx}`}>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl bg-surface-subtle px-3 py-2.5 transition hover:bg-surface-hover"
            >
              <p className="text-sm leading-snug text-text-primary">
                {article.title}
              </p>
              <p className="mt-1 text-xs text-text-faint">
                {article.source}
              </p>
            </a>
          </li>
        ))}
      </ul>

      {filtered.length === 0 && (
        <p className="mt-3 text-xs text-text-faint">
          No recent headlines for this category.
        </p>
      )}
    </div>
  );
}