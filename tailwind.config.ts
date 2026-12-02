import type { Config } from "tailwindcss";

// Design tokens live as CSS variables in src/styles/index.css so that
// high-contrast mode can swap them; Tailwind just maps names to them.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--c-bg) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        cardboard: "rgb(var(--c-cardboard) / <alpha-value>)",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        edge: "rgb(var(--c-edge) / <alpha-value>)",
        brand: "rgb(var(--c-brand) / <alpha-value>)",
        "brand-ink": "rgb(var(--c-brand-ink) / <alpha-value>)",
        escape: "rgb(var(--c-escape) / <alpha-value>)",
      },
      fontFamily: {
        // Baloo 2 covers Latin only; Rubik carries Hebrew (and is the Latin fallback).
        display: ['"Baloo 2"', '"Rubik Variable"', "system-ui", "sans-serif"],
        sans: ['"Rubik Variable"', "system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
      },
      borderRadius: { card: "1.25rem", toy: "1rem" },
    },
  },
  plugins: [],
} satisfies Config;
