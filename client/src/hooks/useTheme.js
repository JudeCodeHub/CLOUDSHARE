import { useSyncExternalStore } from "react";
import { clearChoice, readChoice, saveChoice } from "./storedChoice";

const root = document.documentElement;
const deviceTheme = matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set();

const toTheme = (saved) =>
  saved === "light" || saved === "dark" ? saved : "system";

// Kept outside React, because the top bar and the settings both show it
let theme = toTheme(readChoice("theme"));

const isDarkNow = () =>
  theme === "system" ? deviceTheme.matches : theme === "dark";

const update = () => {
  root.classList.toggle("dark", isDarkNow());
  listeners.forEach((listener) => listener());
};

// "light", "dark", or "system" to follow the device
const setTheme = (next) => {
  theme = next;
  // public/theme.js follows the device when nothing is saved
  if (next === "system") clearChoice("theme");
  else saveChoice("theme", next);
  update();
};

deviceTheme.addEventListener("change", update);

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// public/theme.js sets the first theme, before React starts
export const useTheme = () => {
  const isDark = useSyncExternalStore(subscribe, isDarkNow);
  return {
    theme: useSyncExternalStore(subscribe, () => theme),
    setTheme,
    isDark,
    toggleTheme: () => setTheme(isDark ? "light" : "dark"),
  };
};
