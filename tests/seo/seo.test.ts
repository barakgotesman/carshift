// @vitest-environment node
/// <reference types="node" />
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..", "..");
const html = readFileSync(join(root, "index.html"), "utf8");

/**
 * Reads the `content` of a `<meta>` tag by its name or property.
 *
 * @param key - The `name` or `property` value.
 * @returns The content, or `undefined` when the tag is missing.
 */
function meta(key: string): string | undefined {
  const tag = html.match(new RegExp(`<meta[^>]*(?:name|property)="${key}"[^>]*>`, "s"));
  return tag?.[0].match(/content="([^"]*)"/s)?.[1];
}

describe("index.html head", () => {
  it("has a title and a search-friendly description", () => {
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
    expect(title.startsWith("CarShift")).toBe(true);
    // Search engines show about 60 characters of a title before cutting it.
    expect(title.length).toBeLessThanOrEqual(60);
    const description = meta("description") ?? "";
    // Search engines cut snippets at about 160 characters.
    expect(description.length).toBeGreaterThan(50);
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it("has Open Graph and Twitter card tags with a large image", () => {
    for (const key of ["og:type", "og:site_name", "og:title", "og:description", "og:image", "og:image:alt"]) {
      expect(meta(key), key).toBeTruthy();
    }
    expect(meta("og:image:width")).toBe("1200");
    expect(meta("og:image:height")).toBe("630");
    expect(meta("twitter:card")).toBe("summary_large_image");
    expect(meta("twitter:image")).toBe(meta("og:image"));
  });

  it("uses the site address placeholder for image URLs, never a made-up domain", () => {
    expect(meta("og:image")).toBe("__SITE_URL__/og-image.png");
    expect(html).not.toMatch(/https?:\/\/(?!schema\.org)[a-z0-9.-]+\.[a-z]{2,}/i);
  });

  it("carries valid structured data", () => {
    const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    const data = JSON.parse(json ?? "null") as Record<string, unknown>;
    expect(data["@type"]).toBe("WebApplication");
    expect(data.isAccessibleForFree).toBe(true);
  });

  it("has crawler-readable fallback content", () => {
    expect(html).toMatch(/<noscript>[\s\S]*<h1>CarShift/);
  });
});

describe("linked assets", () => {
  it("ships every file the head links to", () => {
    const paths = [...html.matchAll(/<link[^>]*href="(\/[^"]+)"/g)].map((m) => m[1]!);
    expect(paths).toEqual(expect.arrayContaining(["/icons/favicon.svg", "/favicon.ico", "/apple-touch-icon.png", "/site.webmanifest"]));
    for (const path of [...paths, "/og-image.png", "/robots.txt"]) {
      expect(existsSync(join(root, "public", path)), path).toBe(true);
    }
  });

  it("has a web manifest whose icons exist", () => {
    const manifest = JSON.parse(readFileSync(join(root, "public", "site.webmanifest"), "utf8")) as {
      name: string;
      icons: { src: string }[];
    };
    expect(manifest.name).toBe("CarShift");
    for (const icon of manifest.icons) {
      expect(existsSync(join(root, "public", icon.src)), icon.src).toBe(true);
    }
  });

  it("renders the share image at 1200x630 and the icon sizes it advertises", () => {
    const size = (file: string) => {
      const bytes = readFileSync(join(root, "public", file));
      return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    };
    expect(size("og-image.png")).toEqual([1200, 630]);
    expect(size("apple-touch-icon.png")).toEqual([180, 180]);
    expect(size("icons/icon-192.png")).toEqual([192, 192]);
    expect(size("icons/icon-512.png")).toEqual([512, 512]);
  });

  it("keeps the SVG sources next to their PNG copies", () => {
    expect(existsSync(join(root, "public", "og-image.svg"))).toBe(true);
    expect(existsSync(join(root, "public", "icons", "app-icon.svg"))).toBe(true);
  });
});
