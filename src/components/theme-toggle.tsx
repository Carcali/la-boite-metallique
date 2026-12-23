"use client";

import { Moon, Sun } from "lucide-react";
import { Toggle } from "radix-ui";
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

// Light / dark switch of the top bar. Pressed = dark theme.
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isDark = theme === "dark";

  return (
    <Toggle.Root
      pressed={isDark}
      onPressedChange={(pressed) => chooseTheme(pressed ? "dark" : "light")}
      aria-label="Mode sombre"
      title={isDark ? "Passer en mode clair" : "Passer en mode sombre"}
      className={styles.toggle}
    >
      {/* No icon until the theme is known, rather than a wrong one. */}
      {theme !== null &&
        (isDark ? (
          <Sun aria-hidden size={18} />
        ) : (
          <Moon aria-hidden size={18} />
        ))}
    </Toggle.Root>
  );
}
