/** All five selectable themes. Order is the picker display order. */
export const THEMES = [
  { id: "", label: "Light", dot: "bg-slate-200" },
  { id: "midnight", label: "Midnight", dot: "bg-slate-950" },
  { id: "navy", label: "Navy", dot: "bg-blue-950" },
  { id: "forest", label: "Forest", dot: "bg-emerald-950" },
  { id: "sepia", label: "Sepia", dot: "bg-amber-100" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const COOKIE_NAME = "theme";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year — effectively permanent
