"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { matchTowns, type GeocodeResponse, type GeoPlace } from "@/lib/weather-search";

type Suggestion = {
  key: string;
  label: string;
  sublabel: string;
  href: string;
  active: boolean;
};

const DEBOUNCE_MS = 300;

/**
 * Town search for the weather page. Curated NH towns match instantly and
 * offline; anything else is looked up live via /api/geocode (New Hampshire
 * only). When that lookup is unreachable the list simply stays curated, so
 * the box never breaks or shows an empty dead-end.
 */
export function WeatherSearch({ activeTownId }: { activeTownId: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [places, setPlaces] = useState<GeoPlace[]>([]);
  const [offline, setOffline] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      active: town.id === activeTownId,
    })),
    ...places
      .filter((place) => !localLabels.has(place.name.toLowerCase()))
      .map((place) => ({
        key: `geo:${place.name}:${place.latitude}`,
        label: `${place.name}, NH`,
        sublabel: "New Hampshire",
        href: `/weather?lat=${place.latitude}&lon=${place.longitude}&label=${encodeURIComponent(`${place.name}, NH`)}`,
        active: false,
      })),
  ].slice(0, 8);

  function choose(suggestion: Suggestion) {
    setOpen(false);
    setQuery("");
    router.push(suggestion.href);
  }

  return (
    <div className="relative">
      <label htmlFor="town-search" className="text-xs font-medium text-slate-500">
        Search any New Hampshire town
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
        placeholder="Try Concord, Durham, Littleton…"
        autoComplete="off"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls="town-suggestions"
        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
      />

      {open && suggestions.length > 0 && (
        <ul
          id="town-suggestions"
          role="listbox"
          className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          {suggestions.map((suggestion) => (
            <li key={suggestion.key} role="option" aria-selected={suggestion.active}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(suggestion)}
                className="flex w-full items-baseline justify-between gap-3 px-3 py-2 text-left hover:bg-slate-50"
              >
                <span className="text-sm text-slate-800">{suggestion.label}</span>
                <span className="text-xs text-slate-500">{suggestion.sublabel}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && offline && query.trim().length >= 2 && (
        <p className="mt-1 text-xs text-slate-500">
          Live town search is unreachable right now — showing our curated New
          Hampshire list.
        </p>
      )}
    </div>
  );
}
