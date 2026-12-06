import { useEffect, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

/** Keep in step with the inline script in index.html. */
const STORAGE_KEY = "nexplay.theme";
const THEME_COLORS: Record<Theme, string> = {
  light: "#ffefe8",
  dark: "#1d1726",
};
const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function savedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null; // Storage blocked: follow the system.
  }
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[theme]);
  for (const listener of listeners) listener();
}

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The page's appearance. It follows the system until the toggle is used;
 * from then on the choice is saved on this device.
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, currentTheme);

  useEffect(() => {
    const media = systemDark();
    const follow = () => {
      if (savedTheme() === null) apply(media.matches ? "dark" : "light");
    };
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Not saved: the choice lasts until the page is reloaded.
    }
    apply(next);
  };

  return { theme, toggle };
}
