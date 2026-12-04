"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type Mode = "dark" | "light";

const STORAGE_KEY = "sse_support_theme";

const Context = createContext<{ mode: Mode; toggleMode: () => void }>({
  mode: "dark",
  toggleMode: () => {},
});

function applyMode(mode: Mode) {
  const root = document.documentElement;
  root.classList.toggle("light", mode === "light");
  root.classList.toggle("dark", mode === "dark");
}

function readSaved(): Mode {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("dark");

  // The inline script in layout.tsx already applied the class before paint;
  // this just syncs React state with it.
  useEffect(() => {
    const saved = readSaved();
    setMode(saved);
    applyMode(saved);
  }, []);

  // Keep multiple tabs in sync.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== STORAGE_KEY) return;
      const next: Mode = e.newValue === "light" ? "light" : "dark";
      setMode(next);
      applyMode(next);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Side effects live outside the state updater (updaters must be pure and
  // run twice in StrictMode).
  const toggleMode = useCallback(() => {
    const next: Mode = mode === "dark" ? "light" : "dark";
    setMode(next);
    applyMode(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable (private mode) — theme still applies for the session */
    }
  }, [mode]);

  const value = useMemo(() => ({ mode, toggleMode }), [mode, toggleMode]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useThemeMode() {
  return useContext(Context);
}
