import type { Config } from "tailwindcss";

// Design tokens live as CSS variables in src/styles/index.css so that
// high-contrast mode can swap them; Tailwind just maps names to them.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // Height-based breakpoint: roomier spacing only when the window is tall enough to afford it.
      screens: { tall: { raw: "(min-height: 46rem)" } },
      colors: {
        night: "rgb(var(--c-night) / <alpha-value>)",
        "night-2": "rgb(var(--c-night-2) / <alpha-value>)",
        steel: "rgb(var(--c-steel) / <alpha-value>)",
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        ink: "rgb(var(--c-ink) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        signal: "rgb(var(--c-blue) / <alpha-value>)",
        orange: "rgb(var(--c-orange) / <alpha-value>)",
        sun: "rgb(var(--c-sun) / <alpha-value>)",
        transit: "rgb(var(--c-green) / <alpha-value>)",
      },
      fontFamily: {
        // Archivo is the Latin voice (its width axis gives wide display caps);
        // Heebo carries Hebrew in the same grotesque register.
        display: ['"Archivo Variable"', '"Heebo Variable"', "system-ui", "sans-serif"],
        sans: ['"Archivo Variable"', '"Heebo Variable"', "system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
      },
      borderRadius: { plate: "1.1rem" },
    },
  },
  plugins: [],
} satisfies Config;
