import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import type { SiderealChart } from '@almamesh/browser/types';
import {
  buildReportMessages,
  estimateReadingCost,
  fetchOpenRouterModels,
  findModelPricing,
  READING_OUTPUT_BUDGET,
  REPORT_ENGINE_MODEL,
  REPORT_PROMPT_SET,
  REPORT_SECTIONS,
  REPORT_WORD_TARGETS,
  streamNatalInterpretation,
  streamReportTimeline,
  type AnalysisInstant,
  type ModelPricing,
  type NatalInterpretation,
  type ProviderConfig,
  type ReportTimelineContent,
} from '@almamesh/llm';
import { completionUsage } from './openrouterUsage';
import { PAID_AI_SKIP_REASON, paidAiKey } from './paidAi';
import {
  catalogCostUsd,
  completedRunStats,
  reasoningCapOverruns,
  reportSectionWords,
  sectionUsageRow,
  type RunStats,
  type SectionUsageRow,
  type Voices,
} from './sectionUsage';

/**
 * Full report REAL check (no browser): the nine report-v2 sections against
 * live OpenRouter, three runs. Records per run: wall time (natal and timeline
 * run concurrently, as the app does), billed usage.cost and the upstream
 * provider per section, words per voice per section, the date guard's removal
 * count, and the raw reply of any section whose on-screen words differ from
 * the words the model wrote (a dropped voice is replayable offline). Asserts: every section
 * lands; each run's CATALOG-priced cost (its tokens at the catalog price the
 * estimate uses) is inside estimateReadingCost's range; the per-section,
 * per-voice MEDIAN of words across runs is within REPORT_WORD_TARGETS +/-30 %;
 * every request carries reasoning.max_tokens 6000, the report provider
 * preference (sort "price", preferred p50 throughput floor) and no max_tokens;
 * each run's 200 usage rows cover all nine sections. P90 and the medians read
 * completed runs only (a failed run still fails its own soft checks). P90 is
 * asserted only when REPORT_P90_BUDGET_MS is set (the default-model run). Each run is aborted at
 * RUN_DEADLINE_MS; section failures and aborts are soft, and the result JSON
 * (with per-section wall times and safe lifecycle diagnostics) is written even
 * when a run fails. Lifecycle diagnostics contain only section names, elapsed
 * time, HTTP status and fixed error/timeout codes, never request contents.
 * A bounded lifecycle summary also prints to stdout when each run finishes,
 * including a failed run, so hosted logs retain its safe failure evidence.
 *
 * Billed usage.cost depends on which upstream provider OpenRouter routes to.
 * The library asks for the cheapest first but fallbacks stay allowed: a billed
 * total above the estimate, and any provider that ignored the reasoning cap,
 * are annotations, not failures.
 *
 * Nightly:  RUN_PAID_AI_TESTS=1 OPENROUTER_API_KEY=... bun run test:e2e:report:real
 * The default is the production report-engine model. REPORT_REAL_MODEL is the
 * explicit alternate-model override. REPORT_P90_BUDGET_MS adds a latency gate.
 */

const MODEL = process.env.REPORT_REAL_MODEL ?? REPORT_ENGINE_MODEL;
const RUNS = 3;
const P90_BUDGET_MS = process.env.REPORT_P90_BUDGET_MS ? Number(process.env.REPORT_P90_BUDGET_MS) : null;
const KEY = '1990-01-15T12:00:00+00:00';
const FIXTURES = new URL('../../../../backend/tests/fixtures/', import.meta.url);
const REASONING_CAP = 6000;
const PROVIDER_ROUTING = { sort: 'price', preferred_min_throughput: { p50: 25 } };
/** Per-run wall-clock cap: twice the P90 budget, at least 10 minutes. */
const RUN_DEADLINE_MS = Math.max(2 * (P90_BUDGET_MS ?? 0), 600_000);
const AS_OF: AnalysisInstant = { basis: 'chart', instant: new Date('2026-06-09T12:00:00Z') };

interface ReportRun {
  readonly totalMs: number;
  readonly billedUsd: number;
  readonly catalogUsd: number;
  readonly providers: readonly string[];
  readonly rows: readonly SectionUsageRow[];
  readonly sectionMs: readonly SectionTiming[];
  readonly sectionDiagnostics: readonly SectionDiagnostic[];
  readonly words: Readonly<Record<string, Voices>>;
  readonly errors: readonly string[];
  /** Sentences the date guard removed across the four timeline sections. */
  readonly dateGuardRemovals: number | null;
  /**
   * The raw reply of every section whose on-screen words differ from the
   * words the model wrote, so a dropped voice can be replayed offline.
   */
  readonly lostWordReplies: Readonly<Record<string, string>>;
}

/** Wall time of one section request, from send to the full response body. */
interface SectionTiming {
  readonly section: string;
  readonly status: number;
  readonly ms: number;
}

interface SectionDiagnostic {
  readonly type: 'section_start' | 'section_complete' | 'error';
  readonly section: string;
  readonly elapsedMs: number;
  readonly errorCode?: 'SECTION_ERROR' | 'SECTION_TIMEOUT';
  readonly status?: number;
  readonly timeoutKind?: 'total' | 'idle' | 'first_token';
  readonly timeoutLimitMs?: number;
}

/** Closed metadata allowlist: an error message can contain provider content. */
function sectionDiagnostic(event: unknown, elapsedMs: number): SectionDiagnostic | null {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return null;
  if (typeof event !== 'object' || event === null) return null;
  const value = event as Record<string, unknown>;
  if (typeof value.section !== 'string' || !REPORT_SECTIONS.some((section) => section === value.section)) return null;
  if (value.type !== 'section_start' && value.type !== 'section_complete' && value.type !== 'error') return null;
  const base: SectionDiagnostic = { type: value.type, section: value.section, elapsedMs };
  if (value.type !== 'error') return base;
  const timeout = typeof value.timeout === 'object' && value.timeout !== null
    ? value.timeout as Record<string, unknown>
    : null;
  const kind = timeout?.kind;
  const limit = timeout?.limitMs;
  const validTimeout = (kind === 'total' || kind === 'idle' || kind === 'first_token') &&
    typeof limit === 'number' && Number.isFinite(limit) && limit > 0;
  return {
    ...base,
    errorCode: validTimeout ? 'SECTION_TIMEOUT' : 'SECTION_ERROR',
    ...(typeof value.status === 'number' && Number.isInteger(value.status) && value.status >= 100 && value.status <= 599
      ? { status: value.status } : {}),
    ...(validTimeout ? { timeoutKind: kind, timeoutLimitMs: limit } : {}),
  };
}

/** Only closed, bounded lifecycle metadata reaches hosted stdout. */
function printRunDiagnostics(runNumber: number, diagnostics: readonly SectionDiagnostic[]): void {
  const sections = diagnostics.slice(0, REPORT_SECTIONS.length * 2).flatMap((event) => {
    const safe = sectionDiagnostic({
      type: event.type,
      section: event.section,
      status: event.status,
      timeout: { kind: event.timeoutKind, limitMs: event.timeoutLimitMs },
    }, event.elapsedMs);
    return safe === null ? [] : [safe];
  });
  console.log(JSON.stringify({
    event: 'report-run-diagnostics',
    run: Number.isInteger(runNumber) && runNumber >= 1 && runNumber <= RUNS ? runNumber : null,
    sections,
  }));
}

interface ReportOutput {
  natal: NatalInterpretation | null;
  timeline: ReportTimelineContent | null;
  dateGuardRemovals: number | null;
}

/** Raw replies of the sections whose parsed words differ from the reply's words. */
function lostWordReplies(
  rows: readonly SectionUsageRow[],
  words: Readonly<Record<string, Voices>>,
  replies: Readonly<Record<string, string>>,
): Record<string, string> {
  const lost = rows.filter((row) => {
    const shown = words[row.section];
    return shown !== undefined && (shown.layman !== row.layman || shown.technical !== row.technical);
  });
  return Object.fromEntries(lost.map((row) => [row.section, replies[row.section] ?? '']));
}

function goldenChart(): SiderealChart {
  const read = (name: string) => JSON.parse(readFileSync(new URL(name, FIXTURES), 'utf8')) as Record<string, object>;
  return { ...read('chart_golden_de421.json')[KEY], ...read('predictive_golden_de421.json')[KEY] } as SiderealChart;
}

/** Distinct providers whose billed cost for a section was above its catalog price. */
function pricierProviders(rows: readonly SectionUsageRow[], pricing: ModelPricing): string[] {
  const pricier = rows.filter((row) => row.costUsd > catalogCostUsd([row], pricing) * 1.01);
  return [...new Set(pricier.map((row) => `${row.provider} (${row.section} $${row.costUsd.toFixed(4)})`))];
}

function annotate(description: string): void {
  test.info().annotations.push({ type: 'warning', description });
  console.warn(description);
}

interface RunSummary extends RunStats {
  readonly capOverruns: readonly string[];
}

/** P90 and medians over completed runs only; cap overruns over every run. */
function summarize(runs: readonly ReportRun[]): RunSummary {
  return {
    ...completedRunStats(runs, REPORT_SECTIONS),
    capOverruns: runs.flatMap((r, i) => reasoningCapOverruns(r.rows, REASONING_CAP).map((o) => `run ${i + 1} ${o}`)),
  };
}

/** code/name/message of a rejected fetch and its `cause` only: never headers or the key. */
function describeFetchFailure(err: unknown): string {
  const part = (value: unknown): string => {
    if (typeof value !== 'object' || value === null) return String(value);
    const row = value as { code?: unknown; name?: unknown; message?: unknown };
    return [row.code, row.name, row.message].filter((v) => v !== undefined).map(String).join(' ');
  };
  const cause = typeof err === 'object' && err !== null ? (err as { cause?: unknown }).cause : undefined;
  return cause === undefined ? part(err) : `${part(err)}; cause: ${part(cause)}`;
}

function writeResult(result: object): void {
  mkdirSync('test-results', { recursive: true });
  writeFileSync(`test-results/report-real-${MODEL.replace(/\W/g, '_')}.json`, JSON.stringify(result, null, 2));
}

/** Drain one generator, collecting its error events and its completed result. */
async function drain<E extends { readonly type: string }>(
  events: AsyncGenerator<E>,
  errors: string[],
  onComplete: (event: E) => void,
  sectionDiagnostics: SectionDiagnostic[],
  started: number,
): Promise<void> {
  for await (const e of events) {
    const diagnostic = sectionDiagnostic(e, Date.now() - started);
    if (diagnostic !== null) sectionDiagnostics.push(diagnostic);
    if (e.type === 'error' && 'section' in e && 'message' in e) errors.push(`${String(e.section)}: ${String(e.message)}`);
    if (e.type === 'complete') onComplete(e);
  }
}

/**
 * One full reading, natal and timeline concurrently, as the app runs them.
 * Aborted at RUN_DEADLINE_MS so a slow upstream fails the run (with its
 * partial rows) instead of hanging the test to its timeout.
 */
async function runOnce(chart: SiderealChart, config: ProviderConfig, pricing: ModelPricing, runNumber: number): Promise<ReportRun> {
  const rows: SectionUsageRow[] = [];
  const sectionMs: SectionTiming[] = [];
  const sectionDiagnostics: SectionDiagnostic[] = [];
  const bodies: Record<string, unknown>[] = [];
  const t0 = Date.now();
  const errors: string[] = [];
  const replies: Record<string, string> = {};
  const fetchImpl: typeof fetch = async (input, init) => {
    const requestBody = String(init?.body ?? '');
    bodies.push(JSON.parse(requestBody) as Record<string, unknown>);
    const started = Date.now();
    let res: Response;
    try {
      res = await fetch(input, init);
    } catch (err) {
      const section = /SECTION:([a-z0-9_]+)/.exec(requestBody)?.[1] ?? '?';
      errors.push(`fetch rejected (${section}) after ${Date.now() - started} ms: ${describeFetchFailure(err)}`);
      throw err;
    }
    // Report sections stream, and their idle cap watches the bytes: hand the
    // body to the library as it arrives and read the usage on the way
    // through. A pass-through, not res.clone(): a clone keeps the connection
    // open after the library cancels its reader (reasoning cap, in-band
    // error), and awaiting it hung a live run for 40 minutes.
    if (!res.body) return res;
    const decoder = new TextDecoder();
    let text = '';
    const tap = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        text += decoder.decode(chunk, { stream: true });
        controller.enqueue(chunk);
      },
      flush() {
        text += decoder.decode();
        const row = sectionUsageRow(requestBody, res.status, text);
        if (!row) return;
        rows.push(row);
        replies[row.section] = completionUsage(text).content;
        sectionMs.push({ section: row.section, status: res.status, ms: Date.now() - started });
      },
    });
    return new Response(res.body.pipeThrough(tap), { status: res.status, statusText: res.statusText, headers: res.headers });
  };
  const out: ReportOutput = { natal: null, timeline: null, dateGuardRemovals: null };
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), RUN_DEADLINE_MS);
  const signal = deadline.signal;
  try {
    await Promise.all([
      drain(streamNatalInterpretation({ chart, asOf: AS_OF, config, fetchImpl, signal, promptSet: REPORT_PROMPT_SET }), errors, (e) => {
        if (e.type === 'complete') out.natal = e.interpretation;
      }, sectionDiagnostics, t0),
      drain(streamReportTimeline({ chart, asOf: AS_OF, config, fetchImpl, signal }), errors, (e) => {
        if (e.type !== 'complete') return;
        out.timeline = e.timeline;
        out.dateGuardRemovals = e.dateGuardRemovals;
      }, sectionDiagnostics, t0),
    ]);
  } catch (err) {
    const reason = signal.aborted ? `deadline ${RUN_DEADLINE_MS / 1000} s exceeded` : String(err);
    errors.push(`run aborted: ${reason}`);
  } finally {
    clearTimeout(timer);
    printRunDiagnostics(runNumber, sectionDiagnostics);
  }
  const totalMs = Date.now() - t0;
  for (const body of bodies) {
    expect.soft(body.reasoning).toEqual({ max_tokens: REASONING_CAP });
    expect.soft(body.provider).toEqual(PROVIDER_ROUTING);
    expect.soft(body).not.toHaveProperty('max_tokens');
  }
  const { natal, timeline } = out;
  const words =
    natal !== null && timeline !== null
      ? Object.fromEntries(REPORT_SECTIONS.map((s) => [s, reportSectionWords(s, natal, timeline)]))
      : {};
  return {
    totalMs,
    billedUsd: rows.reduce((s, r) => s + r.costUsd, 0),
    catalogUsd: catalogCostUsd(rows, pricing),
    providers: [...new Set(rows.map((r) => r.provider))],
    rows,
    sectionMs,
    sectionDiagnostics,
    words,
    errors,
    dateGuardRemovals: out.dateGuardRemovals,
    lostWordReplies: lostWordReplies(rows, words, replies),
  };
}

test('[real] full report-v2 reading against live OpenRouter (3 runs)', async () => {
  const apiKey = paidAiKey();
  test.skip(!apiKey, PAID_AI_SKIP_REASON);
  test.setTimeout(RUNS * RUN_DEADLINE_MS + 600_000);

  const config: ProviderConfig = {
    engine: 'openai-http',
    model: MODEL,
    privacyMode: 'cloud_premium',
    baseUrl: 'https://openrouter.ai/api/v1',
    apiKey,
  };
  const chart = goldenChart();
  const pricing = findModelPricing(await fetchOpenRouterModels({ config }), MODEL);
  const messages = buildReportMessages({ chart, asOf: AS_OF }, { mode: 'layman', language: 'en', lite: false });
  const estimate = estimateReadingCost(
    REPORT_SECTIONS.map((s) => messages[s]),
    pricing,
    READING_OUTPUT_BUDGET,
  );
  expect(estimate, `OpenRouter lists no usable price for ${MODEL}`).not.toBeNull();
  if (estimate === null || pricing === null) return;

  const runs: ReportRun[] = [];
  try {
    for (let run = 0; run < RUNS; run += 1) runs.push(await runOnce(chart, config, pricing, run + 1));
  } finally {
    writeResult({ model: MODEL, estimate, pricing, ...summarize(runs), runs });
  }
  const { p90Ms, medianWords, capOverruns, completedRuns } = summarize(runs);

  for (const overrun of capOverruns) annotate(`provider ignored the reasoning cap: ${overrun}`);
  runs.forEach((run, i) => {
    expect.soft(run.errors, `run ${i + 1} every section lands`).toEqual([]);
    const covered = new Set(run.rows.filter((row) => row.status === 200).map((row) => row.section));
    expect.soft([...covered].sort(), `run ${i + 1} usage rows cover all nine sections`).toEqual([...REPORT_SECTIONS].sort());
    expect.soft(run.catalogUsd, `run ${i + 1} catalog-priced cost >= estimate low`).toBeGreaterThanOrEqual(estimate.lowUsd);
    expect.soft(run.catalogUsd, `run ${i + 1} catalog-priced cost <= estimate high`).toBeLessThanOrEqual(estimate.highUsd);
    if (run.billedUsd > estimate.highUsd) {
      annotate(
        `run ${i + 1} billed $${run.billedUsd.toFixed(4)} > estimate high $${estimate.highUsd.toFixed(4)}; ` +
          `pricier upstream: ${pricierProviders(run.rows, pricing).join(', ') || 'none'}`,
      );
    }
  });
  for (const section of REPORT_SECTIONS) {
    const target = REPORT_WORD_TARGETS[section];
    const low = Math.floor(target.low * 0.7);
    const high = Math.ceil(target.high * 1.3);
    for (const voice of ['layman', 'technical'] as const) {
      const n = medianWords[section]?.[voice] ?? 0;
      expect.soft(n, `${section} ${voice} median words >= ${low}`).toBeGreaterThanOrEqual(low);
      expect.soft(n, `${section} ${voice} median words <= ${high}`).toBeLessThanOrEqual(high);
    }
  }
  if (P90_BUDGET_MS !== null) expect(p90Ms, `P90 over ${completedRuns} completed of ${RUNS} runs`).toBeLessThan(P90_BUDGET_MS);
});
