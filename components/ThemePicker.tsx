"use client";

import { useEffect, useRef, useState } from "react";
import { THEMES, COOKIE_NAME, COOKIE_MAX_AGE, type ThemeId } from "@/lib/theme";

function resolveTheme(raw: string): ThemeId {
  return THEMES.some((t) => t.id === raw) ? (raw as ThemeId) : "";
}

function setCookie(name: string, value: string, maxAge: number) {
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
    value,
  )};path=/;max-age=${maxAge};SameSite=Lax`;
}

/** Compact theme switcher in the nav header. Sets a cookie so the theme
 *  persists across pages and browser restarts without any server storage. */
export function ThemePicker({ current }: { current: string }) {
  const [active, setActive] = useState<ThemeId>(resolveTheme(current));
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(id: ThemeId) {
    setActive(id);
    setOpen(false);
    setCookie(COOKIE_NAME, id, COOKIE_MAX_AGE);
    if (!id) {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.dataset.theme = id;
    }
    triggerRef.current?.focus();
  }

  const activeTheme = THEMES.find((t) => t.id === active) ?? THEMES[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Change colour theme"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-1.5 text-xs text-text-muted transition hover:border-border-hover hover:text-text-secondary"
      >
        <span
          className={`inline-block h-3 w-3 rounded-full ring-1 ring-inset ring-border ${activeTheme.dot}`}
        />
        <span className="hidden sm:inline">{activeTheme.label}</span>
      </button>

      {open && (
        <div
          role="group"
          aria-label="Colour theme"
          className="absolute right-0 z-30 mt-1 w-36 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
        >
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              aria-pressed={active === theme.id}
              onClick={() => choose(theme.id)}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                active === theme.id
                  ? "bg-surface-subtle text-text-primary"
                  : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
              }`}
            >
              <span
                className={`inline-block h-3 w-3 rounded-full ring-1 ring-inset ring-border ${theme.dot}`}
              />
              {theme.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
