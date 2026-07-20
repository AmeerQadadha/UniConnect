import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

const STORAGE_KEY = "uniConnectTheme";
const ACCENT_STORAGE_KEY = "uniConnectAccent";
const TRANSITION_MS = 400;
const THEME_OPTIONS = [
  {
    id: "light",
    label: "Light",
    description: "Clean light workspace",
    swatch: "#f8fafc",
    ring: "#dbe4ee"
  },
  {
    id: "dark",
    label: "Dark",
    description: "Deep navy workspace",
    swatch: "#0b1220",
    ring: "#203554"
  }
];
const THEME_SEQUENCE = THEME_OPTIONS.map((option) => option.id);
const THEME_LABELS = Object.fromEntries(THEME_OPTIONS.map((option) => [option.id, option.label]));

const DarkModeContext = createContext(null);

function normalizeTheme(value) {
  return THEME_SEQUENCE.includes(value) ? value : null;
}

function getInitialTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const normalized = normalizeTheme(stored === "navy" ? "dark" : stored === "white" ? "light" : stored);
    if (normalized) return normalized;
  } catch {
    /* ignore */
  }
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

function applyTheme(theme, animate) {
  const root = document.documentElement;
  const normalizedTheme = normalizeTheme(theme === "navy" ? "dark" : theme === "white" ? "light" : theme) || "light";

  if (animate) {
    root.classList.add("theme-transition");
  }

  root.setAttribute("data-theme", normalizedTheme);
  root.setAttribute("data-accent", "blue");
  root.classList.toggle("dark", normalizedTheme === "dark");

  if (animate) {
    setTimeout(() => root.classList.remove("theme-transition"), TRANSITION_MS);
  }

  try {
    localStorage.setItem(STORAGE_KEY, normalizedTheme);
    localStorage.setItem(ACCENT_STORAGE_KEY, "blue");
  } catch {
    /* ignore */
  }
}

export function DarkModeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [didMount, setDidMount] = useState(false);

  // Apply theme on initial mount without animation
  useEffect(() => {
    applyTheme(theme, false);
    setDidMount(true);
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (!didMount) return;
    applyTheme(theme, true);
  }, [theme, didMount]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const setDarkMode = useCallback((enabled) => {
    setTheme(enabled ? "dark" : "light");
  }, []);

  const setThemeMode = useCallback((nextTheme) => {
    setTheme(normalizeTheme(nextTheme === "navy" ? "dark" : nextTheme === "white" ? "light" : nextTheme) || "light");
  }, []);

  const currentIndex = THEME_SEQUENCE.indexOf(theme);
  const nextTheme = THEME_SEQUENCE[(currentIndex + 1) % THEME_SEQUENCE.length];

  const value = useMemo(
    () => ({
      theme,
      themeLabel: THEME_LABELS[theme],
      themeOptions: THEME_OPTIONS,
      nextTheme,
      nextThemeLabel: THEME_LABELS[nextTheme],
      accent: "blue",
      accentLabel: "Blue",
      accentOptions: [],
      isDark: theme === "dark",
      toggleTheme,
      setDarkMode,
      setThemeMode,
      setAccentMode: () => {}
    }),
    [theme, nextTheme, toggleTheme, setDarkMode, setThemeMode]
  );

  return (
    <DarkModeContext.Provider value={value}>{children}</DarkModeContext.Provider>
  );
}

export function useDarkMode() {
  const ctx = useContext(DarkModeContext);
  if (!ctx) {
    throw new Error("useDarkMode must be used within a DarkModeProvider");
  }
  return ctx;
}
