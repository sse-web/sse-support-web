"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Mode = "dark" | "light";

const Context = createContext<{ mode: Mode; toggleMode: () => void }>({
  mode: "dark",
  toggleMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("sse_support_theme");
    const next: Mode = saved === "light" ? "light" : "dark";
    setMode(next);
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next === "dark");
  }, []);

  function toggleMode() {
    setMode((prev) => {
      const next: Mode = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem("sse_support_theme", next);
      document.documentElement.classList.toggle("light", next === "light");
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }

  return (
    <Context.Provider value={{ mode, toggleMode }}>
      {children}
    </Context.Provider>
  );
}

export function useThemeMode() {
  return useContext(Context);
}
