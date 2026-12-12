"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { matchTowns } from "@/lib/weather-search";
import type { GeoPlace, GeocodeResponse } from "@/lib/weather-search";

type Suggestion = {
  key: string;
  label: string;
  sublabel: string;
  href: string;
};

const DEBOUNCE_MS = 300;

/** Compact search toggled by a magnifying glass icon in the top right. */
export function WeatherSearchIcon() {
  const router = useRouter();
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<GeoPlace[]>([]);
  const [offline, setOffline] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocumentMouseDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowSearch(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onDocumentMouseDown);
    return () => document.removeEventListener("mousedown", onDocumentMouseDown);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setPlaces([]);
      setOffline(false);
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(query.trim())}`,
        );
        if (!res.ok) throw new Error(`geocode ${res.status}`);
        const data = (await res.json()) as GeocodeResponse;
        setPlaces(data.places);
        setOffline(data.offline);
      } catch {
        setPlaces([]);
        setOffline(true);
      }
    }, DEBOUNCE_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  const local = matchTowns(query);
  const localLabels = new Set(local.map((t) => t.shortLabel.toLowerCase()));

  const suggestions: Suggestion[] = [
    ...local.map((t) => ({
      key: `town:${t.id}`,
      label: t.name,
      sublabel: t.region,
      href: `/weather?town=${t.id}`,
    })),
    ...places
      .filter((p) => !localLabels.has(p.name.toLowerCase()))
      .map((p) => ({
        key: `geo:${p.name}:${p.latitude}`,
        label: `${p.name}, NH`,
        sublabel: "New Hampshire",
        href: `/weather?lat=${p.latitude}&lon=${p.longitude}&label=${encodeURIComponent(`${p.name}, NH`)}`,
      })),
  ].slice(0, 8);

  function choose(suggestion: Suggestion) {
    setShowSearch(false);
    setQuery("");
    router.push(suggestion.href);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setShowSearch(!showSearch)}
        aria-label="Search towns"
        className="rounded-xl border border-border bg-surface px-3 py-1.5 text-sm text-text-muted transition hover:border-border-hover hover:text-text-secondary"
      >
        🔍
      </button>

      {showSearch && (
        <div className="absolute right-0 z-10 mt-2 w-72 rounded-2xl border border-border bg-surface p-3 shadow-lg">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setShowSearch(false);
                setQuery("");
              }
              if (e.key === "Enter" && suggestions[0]) choose(suggestions[0]);
            }}
            placeholder="Search any NH town…"
            autoFocus
            autoComplete="off"
            className="w-full rounded-xl border bg-surface-subtle px-3 py-2 text-sm outline-none transition placeholder:text-text-faint focus:border-border-hover"
            style={{ borderColor: "var(--input-border)" }}
          />

          {suggestions.length > 0 && (
            <ul className="mt-2 max-h-60 overflow-y-auto">
              {suggestions.map((suggestion) => (
                <li key={suggestion.key}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(suggestion)}
                    className="flex w-full items-baseline justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-surface-subtle"
                  >
                    <span className="text-text-primary">{suggestion.label}</span>
                    <span className="text-xs text-text-faint">
                      {suggestion.sublabel}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {offline && query.trim().length >= 2 && (
            <p className="mt-2 text-xs text-text-faint">
              Live search unreachable — showing curated NH towns.
            </p>
          )}
        </div>
      )}
    </div>
  );
}