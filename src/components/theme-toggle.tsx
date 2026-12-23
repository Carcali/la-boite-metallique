"use client";

import { Moon, Sun, type LucideIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import {
  isTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from "@/lib/theme";

import styles from "./theme-toggle.module.scss";

const DARK_QUERY = "(prefers-color-scheme: dark)";

// The theme shown changes when the system setting changes, when this button
// sets data-theme on <html>, or when another tab saves a choice.
function subscribe(onChange: () => void) {
  const media = window.matchMedia(DARK_QUERY);
  const observer = new MutationObserver(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY && isTheme(event.newValue)) {
      document.documentElement.dataset.theme = event.newValue;
    }
  };

  media.addEventListener("change", onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener("storage", onStorage);
  return () => {
    media.removeEventListener("change", onChange);
    observer.disconnect();
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Theme {
  return resolveTheme(
    document.documentElement.dataset.theme,
    window.matchMedia(DARK_QUERY).matches,
  );
}

// Unknown on the server: the theme lives in the browser.
function getServerSnapshot(): Theme | null {
  return null;
}

function chooseTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage refused (private browsing…): the choice lasts for this page.
  }
}

const THEME_LABELS: Record<Theme, string> = {
  light: "Lumière claire",
  dark: "Lumière sombre",
};

const THEME_ICONS: Record<Theme, LucideIcon> = { light: Sun, dark: Moon };

// Light / dark switch of the top bar. It shows the current theme ("Lumière
// claire"); a click switches to the other. The visible text changes with the
// theme, so it is a plain button, not a toggle (aria-pressed): its accessible
// name says both the current theme and what a click does.
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // Unknown on the server: laid out as the light theme, but hidden (no wrong
  // label shown, and no jump of the top bar once known).
  const shown = theme ?? "light";
  const other: Theme = shown === "dark" ? "light" : "dark";
  const Icon = THEME_ICONS[shown];

  return (
    <button
      type="button"
      onClick={() => chooseTheme(other)}
      className={styles.toggle}
      data-pending={theme === null || undefined}
    >
      <Icon aria-hidden size={16} />
      {THEME_LABELS[shown]}
      <span className={styles.visuallyHidden}>
        , passer en {THEME_LABELS[other].toLocaleLowerCase("fr")}
      </span>
    </button>
  );
}
