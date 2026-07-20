import { Moon, Sun } from "lucide-react";
import { useDarkMode } from "../Context";
import { MotionButton } from "../motion";

function ThemeToggleButton({ className = "" }) {
  const { isDark, toggleTheme } = useDarkMode();

  return (
    <MotionButton
      type="button"
      className={`group flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-600 shadow-sm shadow-slate-950/5 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:text-slate-950 hover:shadow-md dark:border-[#203554] dark:bg-[#0f172a]/85 dark:text-[#dbeafe] dark:shadow-black/30 dark:hover:border-[#3b82f6]/50 dark:hover:bg-[#13213a] dark:hover:text-white ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? (
        <Sun size={19} strokeWidth={2.1} aria-hidden="true" />
      ) : (
        <Moon size={19} strokeWidth={2.1} aria-hidden="true" />
      )}
    </MotionButton>
  );
}

export default ThemeToggleButton;
