/**
 * Live AI tests call OpenRouter and cost money. Many shells export OPENROUTER_API_KEY all the time,
 * so a key alone never starts one: it also takes RUN_PAID_AI_TESTS=1.
 *
 * The nightly sets both (dagger/src/index.ts) and fails if a live test still skips. It finds those
 * skips by the key's name, so the reason must keep naming it.
 */
export const PAID_AI_SKIP_REASON = 'calls a paid AI model: set RUN_PAID_AI_TESTS=1 and OPENROUTER_API_KEY to run it';

/** The OpenRouter key, or undefined unless paid AI tests were asked for. */
export function paidAiKey(env: Readonly<Record<string, string | undefined>> = process.env): string | undefined {
  return env.RUN_PAID_AI_TESTS === '1' ? env.OPENROUTER_API_KEY : undefined;
}
