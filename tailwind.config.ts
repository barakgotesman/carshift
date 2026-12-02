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
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        line: "rgb(var(--c-line) / <alpha-value>)",
        brand: "rgb(var(--c-brand) / <alpha-value>)",
        "brand-ink": "rgb(var(--c-brand-ink) / <alpha-value>)",
        escape: "rgb(var(--c-escape) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["system-ui", "Segoe UI", "Roboto", "Arial", "Heebo", "sans-serif"],
      },
      borderRadius: { card: "1.25rem" },
    },
  },
  plugins: [],
} satisfies Config;
