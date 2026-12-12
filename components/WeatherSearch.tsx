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

export function WeatherSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [places, setPlaces] = useState<GeoPlace[]>([]);
  const [offline, setOffline] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close the dropdown when clicking outside the component.
  useEffect(() => {
    function onDocumentMouseDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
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
  const localLabels = new Set(local.map((town) => town.shortLabel.toLowerCase()));

  const suggestions: Suggestion[] = [
    ...local.map((town) => ({
      key: `town:${town.id}`,
      label: town.name,
      sublabel: town.region,
      href: `/weather?town=${town.id}`,
    })),
    ...places
      .filter((place) => !localLabels.has(place.name.toLowerCase()))
      .map((place) => ({
        key: `geo:${place.name}:${place.latitude}`,
        label: `${place.name}, NH`,
        sublabel: "New Hampshire",
        href: `/weather?lat=${place.latitude}&lon=${place.longitude}&label=${encodeURIComponent(`${place.name}, NH`)}`,
      })),
  ].slice(0, 8);

  function choose(suggestion: Suggestion) {
    setOpen(false);
    setQuery("");
    router.push(suggestion.href);
  }

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor="town-search" className="text-sm font-medium text-text-primary">
        Search for your town:
      </label>
      <input
        id="town-search"
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key === "Enter" && suggestions[0]) choose(suggestions[0]);
        }}
        placeholder="e.g. Concord, Durham, North Conway…"
        autoComplete="off"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls="town-suggestions"
        className="mt-1.5 w-full rounded-xl border bg-surface-subtle px-4 py-2.5 text-sm outline-none transition placeholder:text-text-faint focus:border-border-hover focus:bg-surface"
        style={{ borderColor: "var(--input-border)" }}
      />

      {open && suggestions.length > 0 && (
        <ul
          id="town-suggestions"
          role="listbox"
          className="absolute z-10 mt-1.5 w-full overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
        >
          {suggestions.map((suggestion) => (
            <li key={suggestion.key} role="option">
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(suggestion)}
                className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-surface-subtle"
              >
                <span className="text-sm text-text-primary">{suggestion.label}</span>
                <span className="text-xs text-text-faint">
                  {suggestion.sublabel}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && offline && query.trim().length >= 2 && (
        <p className="mt-2 text-xs text-text-faint">
          Live town search is unreachable at the moment — showing our curated
          New Hampshire list.
        </p>
      )}
    </div>
  );
}
