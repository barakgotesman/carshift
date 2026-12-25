import { defineConfig } from "vite";

/**
 * Builds the multiplayer server (`server/index.ts`) into one Node file, `server-dist/index.js`.
 *
 * It bundles the shared game modules (engine, solver, level pack, room rules) straight from `src`,
 * so the server always plays by the same rules as the browser. Packages from node_modules (`ws`,
 * `zod`) stay external and are installed on Railway.
 */
export default defineConfig({
  build: {
    ssr: "server/index.ts",
    outDir: "server-dist",
    emptyOutDir: true,
    target: "node22",
    sourcemap: true,
    rollupOptions: { output: { entryFileNames: "index.js" } },
  },
});
