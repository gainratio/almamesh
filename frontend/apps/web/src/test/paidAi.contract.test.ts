/**
 * Live AI tests cost money, so a key in the shell must never be enough to start one.
 * e2e/paidAi.ts is the only place that decides; this pins what it decides and that nothing goes around it.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PAID_AI_SKIP_REASON, paidAiKey } from '../../e2e/paidAi';

const E2E_DIR = resolve(__dirname, '../../e2e');
const KEY = 'made-up-key';

/** Does any line of code, comments aside, name a provider's key, such as OPENROUTER_API_KEY? */
function namesAProviderKey(file: string): boolean {
  const isComment = /^\s*(?:\/\/|\/?\*)/;
  return readFileSync(join(E2E_DIR, file), 'utf8')
    .split('\n')
    .some((line) => /\w_API_KEY\b/.test(line) && !isComment.test(line));
}

describe('paid AI tests', () => {
  it('stay off when the shell has a key but nobody asked for them', () => {
    expect(paidAiKey({ OPENROUTER_API_KEY: KEY })).toBeUndefined();
  });

  it.each(['', '0', 'false', 'yes'])('stay off when the switch is %j, not 1', (value) => {
    expect(paidAiKey({ OPENROUTER_API_KEY: KEY, RUN_PAID_AI_TESTS: value })).toBeUndefined();
  });

  it('run when the switch is 1 and there is a key', () => {
    expect(paidAiKey({ OPENROUTER_API_KEY: KEY, RUN_PAID_AI_TESTS: '1' })).toBe(KEY);
  });

  it('say what to set when they skip', () => {
    expect(PAID_AI_SKIP_REASON).toContain('RUN_PAID_AI_TESTS=1');
    expect(PAID_AI_SKIP_REASON).toContain('OPENROUTER_API_KEY');
  });

  it('can only get a key through paidAi.ts', () => {
    const files = readdirSync(E2E_DIR, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.ts'));
    expect(files.filter(namesAProviderKey)).toEqual(['paidAi.ts']);
  });
});
