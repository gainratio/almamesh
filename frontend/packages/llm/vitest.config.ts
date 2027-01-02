import { defineConfig } from "vitest/config";
import { TEST_LIMITS } from "../../vitest.limits.mjs";

// `@almamesh/browser` consumes the compiled npm `@gainratio/browser`
// package, so no workspace aliases are needed here.
export default defineConfig({
  test: {
    ...TEST_LIMITS,
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Months are told in the viewer's calendar, so the expected ones need one fixed zone.
    // A test about another zone sets its own.
    env: { TZ: "UTC" },
  },
});
