import { defineConfig } from "vitest/config";

// `@almamesh/browser` consumes the compiled npm `@gainratio/browser`
// package, so no workspace aliases are needed here.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Months are told in the viewer's calendar, so the expected ones need one fixed zone.
    // A test about another zone sets its own.
    env: { TZ: "UTC" },
  },
});
