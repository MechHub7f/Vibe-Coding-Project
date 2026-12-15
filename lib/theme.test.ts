import { describe, expect, it } from "vitest";
import { COOKIE_MAX_AGE, COOKIE_NAME, THEMES } from "@/lib/theme";

describe("THEMES", () => {
  it("holds five themes with unique ids, the empty default id first", () => {
    expect(THEMES).toHaveLength(5);

    const ids = THEMES.map((theme) => theme.id);
    expect(new Set(ids).size).toBe(5);
    expect(ids).toContain("");

    // First picker entry is the default (no cookie) Light theme.
    expect(THEMES[0].id).toBe("");
    expect(THEMES[0].label).toBe("Light");
  });

  it("gives every theme a non-empty label and dot class", () => {
    for (const theme of THEMES) {
      expect(theme.label.trim(), `label for ${theme.id || "default"}`).not.toBe(
        "",
      );
      expect(theme.dot, `dot for ${theme.id || "default"}`).toMatch(/^bg-\S+$/);
    }
  });
});

describe("theme cookie", () => {
  it("is named theme and lasts one year", () => {
    expect(COOKIE_NAME).toBe("theme");
    expect(COOKIE_MAX_AGE).toBe(60 * 60 * 24 * 365);
    // Hand-computed independent check: 365 days in seconds.
    expect(COOKIE_MAX_AGE).toBe(31_536_000);
  });
});
