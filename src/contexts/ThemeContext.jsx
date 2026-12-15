import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

const STORAGE_KEY = "rinascita_night_mode";

const ThemeContext = createContext({
  isNightMode: false,
  toggleNightMode: () => {},
  setNightMode: () => {},
});

function readInitialNightMode() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function ThemeProvider({ children }) {
  const [isNightMode, setIsNightMode] = useState(readInitialNightMode);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isNightMode);
    root.classList.toggle("night-mode", isNightMode);
    root.style.colorScheme = isNightMode ? "dark" : "light";
    try {
      window.localStorage.setItem(STORAGE_KEY, String(isNightMode));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [isNightMode]);

  const toggleNightMode = useCallback(() => {
    setIsNightMode((prev) => !prev);
  }, []);

  const setNightMode = useCallback((value) => {
    setIsNightMode(Boolean(value));
  }, []);

  return (
    <ThemeContext.Provider value={{ isNightMode, toggleNightMode, setNightMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeMode() {
  return useContext(ThemeContext);
}
