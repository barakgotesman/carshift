import { defineConfig } from "vitest/config";

/**
 * Config for the offline level builders only (`tests/levels/*.levels.ts`). They are deliberately
 * kept out of the normal test run: the search takes minutes and writes files.
 */
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/levels/*.levels.ts"],
    testTimeout: 3_600_000,
  },
});
