import { useEffect, useState } from "react";
import { readChoice, saveChoice } from "./storedChoice";

const root = document.documentElement;
const deviceTheme = matchMedia("(prefers-color-scheme: dark)");

// public/theme.js sets the first theme, before React starts
export const useTheme = () => {
  const [isDark, setIsDark] = useState(root.classList.contains("dark"));

  useEffect(() => {
    root.classList.toggle("dark", isDark);
  }, [isDark]);

  // Follow the device until the user has chosen a theme
  useEffect(() => {
    const handleChange = (event) => {
      if (!readChoice("theme")) setIsDark(event.matches);
    };
    deviceTheme.addEventListener("change", handleChange);
    return () => deviceTheme.removeEventListener("change", handleChange);
  }, []);

  const toggleTheme = () => {
    saveChoice("theme", isDark ? "light" : "dark");
    setIsDark(!isDark);
  };

  return { isDark, toggleTheme };
};
