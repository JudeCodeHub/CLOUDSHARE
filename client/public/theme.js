// Runs before the page is drawn, so that dark mode never starts with a white flash
let theme;
try {
  theme = localStorage.getItem("theme");
} catch {
  // Storage can be blocked, then the device decides
}
const isDark = theme
  ? theme === "dark"
  : matchMedia("(prefers-color-scheme: dark)").matches;
document.documentElement.classList.toggle("dark", isDark);
