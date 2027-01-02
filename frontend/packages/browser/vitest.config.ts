import { defineConfig } from "vitest/config";
import { TEST_LIMITS } from "../../vitest.limits.mjs";

// `@gainratio/browser` is an npm package with compiled ESM exports.
// The consumer-owned `?worker` entry is transformed by Vite/Vitest normally.
export default defineConfig({
  test: {
    ...TEST_LIMITS,
    environment: "happy-dom",
    globals: true,
  },
});
