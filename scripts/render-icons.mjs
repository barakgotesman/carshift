#!/usr/bin/env node
/**
 * Renders CarShift's raster brand assets from the SVG sources in `public/`.
 *
 * The SVGs are the source of truth. PNG copies exist because social crawlers
 * (Facebook, X, Slack, WhatsApp) and iOS home screens do not accept SVG.
 * Offline developer tool: the app never runs this; run it after editing an SVG.
 *
 *   node scripts/render-icons.mjs
 *
 * Needs Google Chrome installed (it is used headless through Playwright, so
 * nothing extra is downloaded). The Archivo font is embedded from
 * node_modules so the social card renders with the brand typeface.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pub = (...parts) => join(root, "public", ...parts);

/** Raster outputs: source SVG, target file, pixel size (width x height). */
const JOBS = [
  { svg: "og-image.svg", out: "og-image.png", width: 1200, height: 630 },
  { svg: "icons/app-icon.svg", out: "apple-touch-icon.png", width: 180, height: 180 },
  { svg: "icons/app-icon.svg", out: "icons/icon-192.png", width: 192, height: 192 },
  { svg: "icons/app-icon.svg", out: "icons/icon-512.png", width: 512, height: 512 },
  { svg: "icons/favicon.svg", out: "icons/favicon-32.png", width: 32, height: 32, transparent: true },
];

/**
 * Builds a one-element ICO file around a PNG. Modern ICO files may hold PNG
 * data directly, which keeps this to a 22-byte header.
 *
 * @param {Buffer} png - PNG image data.
 * @param {number} size - Edge length in pixels (at most 255).
 * @returns {Buffer} ICO file contents.
 */
function pngToIco(png, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // image count
  header.writeUInt8(size, 6); // width
  header.writeUInt8(size, 7); // height
  header.writeUInt16LE(1, 10); // colour planes
  header.writeUInt16LE(32, 12); // bits per pixel
  header.writeUInt32LE(png.length, 14); // image data size
  header.writeUInt32LE(22, 18); // offset of the image data
  return Buffer.concat([header, png]);
}

/**
 * Launches Chrome (installed) and falls back to Playwright's own Chromium.
 *
 * @returns {Promise<import("@playwright/test").Browser>} A running browser.
 */
async function launch() {
  try {
    return await chromium.launch({ channel: "chrome" });
  } catch {
    return chromium.launch();
  }
}

const fontPath = join(root, "node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2");
const fontBase64 = (await readFile(fontPath)).toString("base64");
const browser = await launch();
const page = await browser.newPage();

for (const job of JOBS) {
  const svg = await readFile(pub(job.svg), "utf8");
  // The SVG is inlined (not <img>) so the embedded font applies to its <text>.
  await page.setViewportSize({ width: job.width, height: job.height });
  await page.setContent(
    `<!doctype html><style>
      @font-face { font-family: "Archivo"; font-weight: 100 900; src: url(data:font/woff2;base64,${fontBase64}) format("woff2"); }
      html, body { margin: 0; background: transparent; }
      svg { display: block; width: ${job.width}px; height: ${job.height}px; }
    </style>${svg}`,
  );
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ type: "png", omitBackground: job.transparent === true });
  await mkdir(dirname(pub(job.out)), { recursive: true });
  await writeFile(pub(job.out), png);
  console.log(`${job.out}: ${job.width}x${job.height}, ${png.length} bytes`);
  if (job.out === "icons/favicon-32.png") await writeFile(pub("favicon.ico"), pngToIco(png, 32));
}

await browser.close();
console.log("favicon.ico written");
