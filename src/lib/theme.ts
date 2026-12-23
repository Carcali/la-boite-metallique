// Light or dark theme. By default the app follows the system setting
// (light-dark() in styles/_tokens.scss). A choice made with the toggle of the
// top bar is kept in localStorage and set as data-theme on <html>, which
// forces the matching color-scheme.

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_STORAGE_KEY = "theme";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && THEMES.includes(value as Theme);
}

/** The theme shown: the one chosen if any, else the system's. */
export function resolveTheme(chosen: unknown, systemPrefersDark: boolean) {
  if (isTheme(chosen)) return chosen;
  return systemPrefersDark ? "dark" : "light";
}

/**
 * Inline script run in <head> before the page is painted: it sets the theme
 * chosen earlier, so the page does not flash in the other one while loading.
 * Kept tiny and self-contained (no import is available there).
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
