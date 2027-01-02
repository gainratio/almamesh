import { defineConfig } from 'vitest/config';
import { TEST_LIMITS } from '../../vitest.limits.mjs';

export default defineConfig({
  test: {
    ...TEST_LIMITS,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    typecheck: { enabled: true, tsconfig: './tsconfig.test.json', include: ['src/**/*.test.ts'] },
  },
});
