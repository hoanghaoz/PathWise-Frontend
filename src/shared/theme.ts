// Light or dark look of the logged-in app. The choice is kept in localStorage
// and shared by every component through a tiny external store.

export type Theme = "light" | "dark";

const KEY = "pathwise-theme";
const listeners = new Set<() => void>();

export const getTheme = (): Theme => {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light"; // storage can be blocked: stay light
  }
};

export const subscribeTheme = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

const FADE_MS = 450;

export const setTheme = (theme: Theme) => {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Not saved, but the switch still works for this visit.
  }
  // Colours ease from one look to the other (styles in dashboard.css).
  const root = document.documentElement;
  root.classList.add("theme-fade");
  window.setTimeout(() => root.classList.remove("theme-fade"), FADE_MS);
  listeners.forEach((listener) => listener());
};
