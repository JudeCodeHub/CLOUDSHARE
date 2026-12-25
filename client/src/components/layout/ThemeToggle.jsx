import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";

const ThemeToggle = () => {
  const { isDark, toggleTheme } = useTheme();
  const Icon = isDark ? SunIcon : MoonIcon;
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="size-8.5 shrink-0 flex items-center justify-center bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-500 hover:text-slate-900 rounded-xl transition"
    >
      <Icon key={label} className="size-4 animate-fade-in" />
    </button>
  );
};

export default ThemeToggle;
