import { defineConfig, devices } from "@playwright/test";

/** Port the app is served on during E2E runs. */
const PORT = 4173;

/**
 * Browser tests for the critical flows (play, create/share/import, language,
 * settings, responsive layout). They run against a production build served by
 * `vite preview`, the closest thing to what players get.
 *
 * Run once: `npx playwright install chromium`. Then: `npm run test:e2e`.
 */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    // Headless Chromium has no GPU; SwiftShader gives the Three.js board a software WebGL context.
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 5"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
