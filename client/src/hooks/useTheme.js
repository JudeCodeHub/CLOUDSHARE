import { useEffect, useState } from "react";

const root = document.documentElement;
const deviceTheme = matchMedia("(prefers-color-scheme: dark)");

const readChoice = () => {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
};

const saveChoice = (theme) => {
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage can be blocked, then the choice lasts until the next reload
  }
};

// public/theme.js sets the first theme, before React starts
export const useTheme = () => {
  const [isDark, setIsDark] = useState(root.classList.contains("dark"));

  useEffect(() => {
    root.classList.toggle("dark", isDark);
  }, [isDark]);

  // Follow the device until the user has chosen a theme
  useEffect(() => {
    const handleChange = (event) => {
      if (!readChoice()) setIsDark(event.matches);
    };
    deviceTheme.addEventListener("change", handleChange);
    return () => deviceTheme.removeEventListener("change", handleChange);
  }, []);

  const toggleTheme = () => {
    saveChoice(isDark ? "light" : "dark");
    setIsDark(!isDark);
  };

  return { isDark, toggleTheme };
};
