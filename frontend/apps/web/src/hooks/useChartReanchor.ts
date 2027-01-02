/**
 * Keep the active chart's ONE analysis instant on the user's day.
 *
 * Every surface reads the chart's own instant (the provenance footer, the
 * dasha "running" legs, the PDF, every AI prompt) and the predictive layer is
 * pinned to its day (`storedChartReferenceDay`), so they cannot disagree. That
 * pin would freeze a returning visitor's dashboard on the day the chart was
 * calculated; this hook moves the instant forward instead. On the first render
 * of a new day, with the engine booted, it recomputes the chart
 * from its own stored birth as of now (`reanchorChart`), and every surface
 * follows together. No AI is involved, and nothing runs without an engine.
 *
 * A chart saved before the engine learned its newest yogas is recomputed too, and
 * so is every family member's, so a returning visitor sees them without doing anything.
 *
 * At most one attempt per chart per day: a failed recompute leaves the chart as
 * it was (still self-consistent) and is retried tomorrow, never in a loop.
 *
 * From the moment a re-anchor is due (even while the engine still boots) until
 * it settles, the chart is listed in `useChartReanchorStatus` so chat waits
 * instead of streaming an answer the recompute would discard. The entry is
 * cleared whether the attempt lands or fails, and after
 * `REANCHOR_WAIT_LIMIT_MS` at most, so a hung or absent engine cannot lock chat.
 */
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { AyanamsaType } from '@almamesh/browser/types';
import { safeWarn, YOGA_CATALOG_VERSION } from '@almamesh/shared-types';
import {
  newChartReferenceInstant,
  reanchorChart,
  useAyanamsaStore,
  useChartLibraryStore,
  useProfilesStore,
  type ReanchorDeps,
  type StoredChart,
} from '@almamesh/store';

import {
  storedChartRecordsInstant,
  storedChartReferenceDay,
  viewerTimeZone,
} from '../lib/analysisInstant';
import { useChartReanchorStatus } from '../lib/chartReanchorStatus';
import { selectPrimaryStoredChart } from '../lib/predictive';
import { useOptionalChartEngine } from '../providers/chartEngineContext';
import { useDailyReferenceInstant } from './useDailyReferenceInstant';

/** The longest chat waits for a re-anchor before it is enabled anyway. */
export const REANCHOR_WAIT_LIMIT_MS = 30_000;

/** The active wait's release per attempt (`chartId|day`). */
type Waits = Map<string, () => void>;

/**
 * List the chart as re-anchoring so chat waits, unless a wait for this attempt
 * is already active. The wait ends when released or after
 * `REANCHOR_WAIT_LIMIT_MS`; either way its entry is removed, so a later call
 * (the recompute starting late, a StrictMode remount) waits again.
 */
function beginWait(waits: Waits, attempt: string, chartId: string): void {
  if (waits.has(attempt)) {
    return;
  }
  const status = useChartReanchorStatus.getState();
  let limit: ReturnType<typeof setTimeout> | undefined;
  const release = (): void => {
    clearTimeout(limit);
    if (waits.get(attempt) === release) {
      waits.delete(attempt);
    }
    status.settle(chartId, attempt);
  };
  waits.set(attempt, release);
  status.begin(chartId, attempt);
  limit = setTimeout(release, REANCHOR_WAIT_LIMIT_MS);
}

/** End whatever wait is active for this attempt. */
function endWait(waits: Waits, attempt: string): void {
  waits.get(attempt)?.();
}

/** The chart may lack yogas that the engine has learned since it was saved. */
function missesNewYogas(stored: StoredChart): boolean {
  return (stored.sidereal_chart?.yoga_catalog_version ?? 0) < YOGA_CATALOG_VERSION;
}

function usesAnotherAyanamsa(stored: StoredChart, ayanamsa: AyanamsaType): boolean {
  return (stored.sidereal_chart?.snapshot?.ayanamsa ?? 'LAHIRI').toUpperCase() !== ayanamsa;
}

/** One recompute. `onlyYogas`: the chart is up to date apart from the new yogas. */
interface Attempt {
  readonly chartId: string;
  readonly onlyYogas: boolean;
  readonly key: string;
}

function attemptFor(
  chartId: string,
  onlyYogas: boolean,
  today: string,
  ayanamsa: AyanamsaType,
): Attempt {
  return { chartId, onlyYogas, key: `${chartId}|${today}|${ayanamsa}${onlyYogas ? '|yogas' : ''}` };
}

/** Attempts by key. A `spent` one is not made again today. */
interface Attempts {
  readonly running: Set<string>;
  readonly spent: Set<string>;
}

/**
 * Recompute one chart as of now; resolves true when it was saved. An attempt is
 * spent when it failed, and also when it was only for new yogas: an older engine
 * would give back the same chart for ever. Other successes are never recorded, so
 * toggling LAHIRI->KP->LAHIRI works.
 */
async function recompute(
  { chartId, onlyYogas, key }: Attempt,
  { running, spent }: Attempts,
  deps: Pick<ReanchorDeps, 'engine' | 'ayanamsaType'>,
): Promise<boolean> {
  running.add(key);
  try {
    const saved = await reanchorChart(chartId, {
      ...deps,
      library: useChartLibraryStore.getState(),
      referenceInstant: newChartReferenceInstant(),
    });
    if (onlyYogas) spent.add(key);
    return saved;
  } catch (reason) {
    spent.add(key);
    safeWarn('chart.reanchor_failed', reason);
    return false;
  } finally {
    running.delete(key);
  }
}

export function useChartReanchor(): void {
  const engineCtx = useOptionalChartEngine();
  const engine = engineCtx?.engine ?? null;
  const engineError = engineCtx?.error ?? null;
  const startBootstrap = engineCtx?.startBootstrap;
  const queryClient = useQueryClient();
  const activeProfileId = useProfilesStore((s) => s.activeProfileId);
  const ayanamsa = useAyanamsaStore((s) => s.ayanamsa);
  const charts = useChartLibraryStore((s) => s.charts);
  const chart = selectPrimaryStoredChart(charts, activeProfileId);
  const today = useDailyReferenceInstant(viewerTimeZone());
  // A chart that records no instant at all (the oldest backups), or uses a
  // different ayanamsa than the active preference, is behind too.
  const outdated =
    chart !== undefined &&
    (!storedChartRecordsInstant(chart) ||
      storedChartReferenceDay(chart, today) < today ||
      usesAnotherAyanamsa(chart, ayanamsa));
  const onlyYogas = chart !== undefined && !outdated && missesNewYogas(chart);
  const waits = useRef<Waits>(new Map());
  const attempts = useRef<Attempts>({ running: new Set(), spent: new Set() });
  useEffect(() => {
    const active = waits.current;
    return () => {
      for (const release of [...active.values()]) release();
    };
  }, []);

  const chartId = chart?.chart_id;
  useEffect(() => {
    if (chartId === undefined || !(outdated || onlyYogas)) {
      return;
    }
    const attempt = attemptFor(chartId, onlyYogas, today, ayanamsa);
    if (attempts.current.spent.has(attempt.key)) {
      return;
    }
    // Chat waits from the moment a re-anchor is DUE, not from when the engine
    // is up to run it, and again whenever the recompute starts (or a remount
    // happens) with no wait active: an answer streamed across the recompute
    // would be discarded.
    beginWait(waits.current, attempt.key, chartId);
    if (!engine) {
      if (!engineError) startBootstrap?.();
      return;
    }
    if (attempts.current.running.has(attempt.key)) {
      return;
    }
    void recompute(attempt, attempts.current, { engine, ayanamsaType: ayanamsa }).then((saved) => {
      if (saved) {
        void queryClient.invalidateQueries({ queryKey: ['primary-chart'] });
      }
      endWait(waits.current, attempt.key);
    });
  }, [
    engine,
    engineError,
    startBootstrap,
    chartId,
    outdated,
    onlyYogas,
    today,
    ayanamsa,
    queryClient,
  ]);

  // Secondary/family charts are recomputed when their ayanamsa lags behind the
  // preference, so Mesh/Match PDF plates never mix ayanamsas, and for new yogas.
  useEffect(() => {
    if (!engine) return;
    for (const stored of Object.values(charts)) {
      const onlyYogas = !usesAnotherAyanamsa(stored, ayanamsa);
      if (stored.chart_id === chartId || (onlyYogas && !missesNewYogas(stored))) continue;
      const attempt = attemptFor(stored.chart_id, onlyYogas, today, ayanamsa);
      const { running, spent } = attempts.current;
      if (running.has(attempt.key) || spent.has(attempt.key)) continue;
      void recompute(attempt, attempts.current, { engine, ayanamsaType: ayanamsa });
    }
  }, [engine, charts, chartId, today, ayanamsa]);
}
