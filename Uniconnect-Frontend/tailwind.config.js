/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', "ui-sans-serif", "system-ui", "sans-serif"],
        headline: ['"Manrope"', '"Inter"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          DEFAULT: "rgb(var(--brand-rgb) / <alpha-value>)",
          hover: "rgb(var(--brand-hover-rgb) / <alpha-value>)",
          text: "var(--brand-text)",
          ondark: "var(--brand-on-dark)",
        },
        accent: {
          DEFAULT: "rgb(var(--accent-rgb) / <alpha-value>)",
          warm: "var(--accent-warm)",
          "warm-hover": "var(--accent-warm-hover)",
        },
        page: "var(--page-bg)",
        surface: "var(--card-bg)",
        muted: "var(--text-muted)",
        border: "var(--border)",
        /* Back-compat — same tokens as semantic names */
        navy: "rgb(var(--brand-rgb) / <alpha-value>)",
        bronze: "var(--accent-warm)",
      },
    },
  },
  plugins: [],
};
