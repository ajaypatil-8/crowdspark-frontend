"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore, ReactNode } from "react";

type Theme = "dark" | "light";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "dark",
  toggleTheme: () => {},
  isDark: true,
});

// The inline script in app/layout.tsx sets data-theme on <html> before the first
// paint, and that attribute is the source of truth. Reading it through a store means
// the app renders once: no hidden first render and no remount.
const listeners = new Set<() => void>();

const readTheme = (): Theme =>
  document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
const serverTheme = (): Theme => "dark";

function applyTheme(next: Theme) {
  document.documentElement.setAttribute("data-theme", next);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  // Keep other open tabs in step.
  const onStorage = (e: StorageEvent) => {
    if (e.key === "cs_theme") applyTheme(e.newValue === "light" ? "light" : "dark");
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, readTheme, serverTheme);

  // globals.css hides a light-theme page until React has rendered it in light mode.
  useEffect(() => {
    if (theme === readTheme()) document.documentElement.setAttribute("data-theme-ready", "");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    try { localStorage.setItem("cs_theme", next); } catch {}
    applyTheme(next);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isDark: theme === "dark" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
