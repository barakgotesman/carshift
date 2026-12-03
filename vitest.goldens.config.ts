import { defineConfig } from "vitest/config";

/**
 * Config for `npm run test:goldens` only. It runs the golden builder, which is deliberately kept
 * out of the normal test run (see `tests/goldens/build.goldens.ts`).
 */
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["tests/goldens/build.goldens.ts"],
    testTimeout: 600_000,
  },
});
