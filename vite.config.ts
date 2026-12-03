import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/**
 * Public address of the deployed site, without a trailing slash. Set it when
 * building for production (for example `SITE_URL=https://example.com npm run build`).
 * Social sites need an absolute image URL, so without it the share image is
 * referenced by a relative path and may not show in link previews.
 */
const siteUrl = (process.env.SITE_URL ?? "").replace(/\/+$/, "");

/**
 * Fills the `__SITE_URL__` placeholders in `index.html` and, when the site
 * address is known, adds the canonical link and `og:url`. Nothing is invented:
 * with no `SITE_URL` those two tags are simply left out.
 *
 * @returns A Vite plugin that transforms the HTML entry.
 */
function siteUrlPlugin(): Plugin {
  return {
    name: "carshift-site-url",
    transformIndexHtml(html) {
      const filled = html.replaceAll("__SITE_URL__", siteUrl);
      if (!siteUrl) return filled;
      return {
        html: filled,
        tags: [
          { tag: "link", attrs: { rel: "canonical", href: `${siteUrl}/` }, injectTo: "head" },
          { tag: "meta", attrs: { property: "og:url", content: `${siteUrl}/` }, injectTo: "head" },
        ],
      };
    },
  };
}

export default defineConfig({
  plugins: [react(), siteUrlPlugin()],
  test: {
    globals: true,
    // The solver, generator and lazily loaded Three.js screens are slow when many jsdom workers run at once.
    testTimeout: 20_000,
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    exclude: ["tests/e2e/**", "node_modules/**"],
  },
});
