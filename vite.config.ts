import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/**
 * Works out the public site address for the build.
 *
 * An explicit `SITE_URL` wins. On Vercel, `VERCEL_PROJECT_PRODUCTION_URL` (the
 * stable production domain, with no protocol) is the fallback so deployed
 * builds always get absolute share-image, canonical and sitemap URLs without
 * extra setup. Local builds return an empty string and omit those tags.
 *
 * @returns The site origin without a trailing slash, or "" when unknown.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "";
}

/**
 * Public address of the deployed site, without a trailing slash. Set it when
 * building for production (for example `SITE_URL=https://example.com npm run build`).
 * Social sites need an absolute image URL, so without it the share image is
 * referenced by a relative path and may not show in link previews.
 */
const siteUrl = resolveSiteUrl();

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
    /**
     * Writes sitemap.xml and points robots.txt at it. Only when the site
     * address is known, because a sitemap needs absolute URLs.
     */
    async writeBundle(options) {
      if (!siteUrl || !options.dir) return;
      const { writeFile, appendFile } = await import("node:fs/promises");
      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        `  <url><loc>${siteUrl}/</loc></url>`,
        "</urlset>",
        "",
      ].join("\n");
      await writeFile(`${options.dir}/sitemap.xml`, sitemap, "utf-8");
      await appendFile(`${options.dir}/robots.txt`, `\nSitemap: ${siteUrl}/sitemap.xml\n`, "utf-8");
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
