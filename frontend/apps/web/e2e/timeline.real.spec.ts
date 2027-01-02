import { mkdirSync, writeFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { bootEngine, seedChart, LLM_SETTINGS_KEY } from './interpretation.helpers';
import { PAID_AI_SKIP_REASON, paidAiKey } from './paidAi';
import { E2E_REAL_MODEL } from './realModel';
import { completionUsage, type CompletionUsage } from './openrouterUsage';
import { sectionUsageRow, type SectionUsageRow } from './sectionUsage';

/**
 * Current-timeline REAL integration test — REAL chart, LIVE OpenRouter.
 *
 * Guards the "Some timeline sections could not be generated: The road ahead"
 * regression: after the natal reading, the user asks for the current timeline
 * and BOTH timeline sections (The road ahead + the current sky) must render,
 * with no partial-failure notice and a clean console.
 *
 * Every OpenRouter response for the upcoming_periods section is saved to
 * test-results/ so a failure carries the raw model output, not just a symptom.
 *
 * The sections STREAM, but a model that hides its reasoning (E2E_REAL_MODEL
 * thinks 4-7k tokens, ~85 s, with no visible text) shows no words until it is
 * nearly done. So the spec asserts what the app controls: the elapsed counter is
 * on screen right after the click. It records, without asserting, when the first
 * "Thinking… N words" or prose appeared (nightly 2026-10-16 failed a fixed 60 s
 * budget on that model-side silence).
 * Time-to-first-progress, time-to-first-prose, total time, and the run's cost
 * and reasoning (from OpenRouter's `usage` on every section response) are
 * written to test-results/timeline-real-timing-<model>.json.
 *
 * Run:  RUN_PAID_AI_TESTS=1 OPENROUTER_API_KEY=... bunx playwright test --config=playwright.timeline.real.config.ts
 */

const MODEL = process.env.TIMELINE_REAL_MODEL ?? E2E_REAL_MODEL;
const LIVE = '[data-testid^="timeline-live-"]';

test('[real] current timeline generates The road ahead against live OpenRouter', async ({ page }) => {
  const KEY = paidAiKey();
  test.skip(!KEY, PAID_AI_SKIP_REASON);
  test.setTimeout(2_400_000);

  const config = JSON.stringify({
    apiBase: 'https://openrouter.ai/api/v1',
    apiKey: KEY,
    model: MODEL,
    privacyMode: 'cloud_premium',
    engine: 'openai-http',
  });
  await page.addInitScript(
    ([key, cfg]) => {
      window.localStorage.setItem(key as string, cfg as string);
    },
    [LLM_SETTINGS_KEY, config] as const,
  );

  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${String(e)}`));

  const roadAheadResponses: string[] = [];
  const usageRows: SectionUsageRow[] = [];
  const sectionUsage: (CompletionUsage & { section: string; status: number })[] = [];
  page.on('response', async (res) => {
    const body = res.request().postData() ?? '';
    if (!res.url().includes('openrouter.ai/api/v1/chat/completions')) return;
    const section = body.includes('upcoming_periods') ? 'upcoming_periods' : 'current_sky';
    let text: string;
    try {
      text = await res.text();
    } catch (err) {
      if (section === 'upcoming_periods') {
        roadAheadResponses.push(`HTTP ${res.status()} (body unreadable: ${String(err)})`);
      }
      return;
    }
    sectionUsage.push({ section, status: res.status(), ...completionUsage(text) });
    const row = sectionUsageRow(body, res.status(), text);
    if (row) usageRows.push(row);
    if (section === 'upcoming_periods') {
      roadAheadResponses.push(`HTTP ${res.status()}\nREQUEST ${body}\nRESPONSE ${text}`);
    }
  });

  await bootEngine(page);
  await seedChart(page);
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });

  // The timeline is generated on its own (explicit button), independent of the
  // natal reading, so the journey does not wait on the five natal sections.
  const generate = page.getByTestId('generate-timeline').or(page.getByTestId('regenerate-timeline'));
  await expect(generate).toBeEnabled({ timeout: 120_000 });
  await generate.click();
  const t0 = Date.now();

  // The app's own progress (the elapsed counter) is up as soon as generation starts.
  await expect(page.getByTestId('timeline-elapsed')).toBeVisible();
  // First model-driven progress. Recorded, not asserted: a model that hides its
  // reasoning legitimately shows nothing until it is nearly done.
  const firstProgress = page
    .waitForFunction((selector) => document.querySelector(selector) !== null, LIVE, {
      timeout: 1_200_000,
      polling: 250,
    })
    .then(() => Date.now() - t0)
    .catch(() => null);
  // First real prose (after any thinking). Recorded, not asserted: a reasoning
  // model may legitimately think for minutes before writing.
  const firstProse = page
    .waitForFunction(
      (selector) => [...document.querySelectorAll(selector)].some((el) => /Writing/.test(el.textContent ?? '')),
      LIVE,
      { timeout: 1_200_000, polling: 250 },
    )
    .then(async () => {
      const ms = Date.now() - t0;
      await page
        .getByTestId('timeline-progress')
        .screenshot({ path: 'test-results/timeline-real-live.png' })
        .catch(() => undefined);
      return ms;
    })
    .catch(() => null);

  const settled = page
    .getByTestId('current-timeline-section')
    .or(page.getByTestId('timeline-partial-failure'))
    .or(page.getByTestId('timeline-retry'));
  await expect(settled.first()).toBeVisible({ timeout: 1_200_000 });
  await expect(page.getByTestId('timeline-progress')).toHaveCount(0, { timeout: 1_200_000 });

  const totalMs = Date.now() - t0;
  // Never wait on prose that streamed past the poller: settled means done.
  const firstProseMs = await Promise.race([firstProse, Promise.resolve(null)]);
  const firstProgressMs = await Promise.race([firstProgress, Promise.resolve(null)]);
  mkdirSync('test-results', { recursive: true });
  writeFileSync(
    `test-results/timeline-real-timing-${MODEL.replace(/\W/g, '_')}.json`,
    JSON.stringify({
      model: MODEL,
      firstProgressMs,
      firstProseMs,
      totalMs,
      requests: sectionUsage.length,
      sections: usageRows,
      costUsd: sectionUsage.reduce((sum, u) => sum + u.cost, 0),
      reasoningWords: sectionUsage.reduce((sum, u) => sum + u.reasoningWords, 0),
      reasoningTokens: sectionUsage.reduce((sum, u) => sum + u.reasoningTokens, 0),
      promptTokens: sectionUsage.reduce((sum, u) => sum + u.promptTokens, 0),
      completionTokens: sectionUsage.reduce((sum, u) => sum + u.completionTokens, 0),
      providers: [...new Set(sectionUsage.map((u) => u.provider))],
      roadAhead: sectionUsage.filter((u) => u.section === 'upcoming_periods').at(-1)?.content ?? null,
    }),
  );
  writeFileSync('test-results/timeline-real-road-ahead-responses.txt', roadAheadResponses.join('\n\n----\n\n'));
  writeFileSync('test-results/timeline-real-console.txt', errors.join('\n'));
  // Closed metadata survives a failed hosted container without logging chart
  // facts, request bodies or model prose. Keep the visible-content assertions.
  console.log(`timeline-real-result ${JSON.stringify({
    schemaVersion: 1,
    firstProgressMs,
    totalMs,
    responses: usageRows
      .filter(({ section }) => section === 'upcoming_periods' || section === 'current_sky')
      .map(({ section, status, layman, technical, promptTokens, completionTokens, reasoningTokens }) => ({
        section, status, laymanWords: layman, technicalWords: technical,
        promptTokens, completionTokens, reasoningTokens,
      })),
    ui: {
      currentSkyGroups: await page.getByTestId('dashboard-current-sky').count(),
      roadAheadGroups: await page.getByTestId('dashboard-road-ahead').count(),
      partialFailureNotices: await page.getByTestId('timeline-partial-failure').count(),
    },
  })}`);
  await page.screenshot({ path: 'test-results/timeline-real-openrouter.png', fullPage: true });

  await expect(page.getByTestId('timeline-partial-failure')).toHaveCount(0);
  const section = page.getByTestId('current-timeline-section');
  await expect(section).toBeVisible();
  await expect(section.getByTestId('dashboard-current-sky')).toBeVisible();
  await expect(section.getByTestId('dashboard-road-ahead')).toBeVisible();
  await expect(section).toContainText(/the road ahead/i);
  expect(errors.filter((e) => e.startsWith('[error]') || e.startsWith('[pageerror]'))).toEqual([]);
});
