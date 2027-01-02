/**
 * How long a unit test or a hook may run before Vitest calls it hung, for every workspace here. Vitest's own 5 and
 * 10 seconds are too short beside the browser, PDF and backend gates: they report a busy machine as a failing test.
 */
export const TEST_LIMITS = { testTimeout: 30_000, hookTimeout: 30_000 };
