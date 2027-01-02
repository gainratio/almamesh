/**
 * useAssistantPdfExport: make the PDF a person hands to their own AI assistant.
 *
 * Like the report export it reads stored values only, so it works offline, with no
 * AI set up and no written reading. It waits until the chart is as of today and its
 * sky and strength facts are calculated; without those the file is still made, and
 * both the file and `status` say what is missing.
 */
import type { SiderealChart } from '@almamesh/browser/types';
import { safeError, safeWarn, type ProcessedBirthData } from '@almamesh/shared-types';
import {
  useAyanamsaStore,
  useChartLibraryStore,
  useProfilesStore,
  useRectificationRecordsStore,
  whenRectificationRecordsHydrated,
  type StoredChart,
} from '@almamesh/store';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { AssistantFileInput } from '../components/assistant-pdf/assistantFile';
import { storedChartReferenceInstant, viewerTimeZone } from '../lib/analysisInstant';
import { assistantPdfInput } from '../lib/assistantPdfInput';
import { chartReanchorSettled } from '../lib/chartReanchorStatus';
import { downloadAssistantPdf, type SavedAssistantFile } from '../lib/downloadAssistantPdf';
import {
  buildEnsurePredictiveInput,
  predictiveProfileKeyOf,
  selectPrimaryStoredChart,
  storedChartAyanamsa,
} from '../lib/predictive';
import { ensurePredictiveForExport, predictiveContextsFor } from '../lib/predictiveForExport';
import { useOptionalChartEngine } from '../providers/chartEngineContext';
import { useDailyReferenceInstant } from './useDailyReferenceInstant';

export type AssistantPdfStatus =
  | { readonly kind: 'idle' | 'working' | 'failed' }
  | ({ readonly kind: 'saved'; readonly isOutdated: boolean } & SavedAssistantFile);

export interface UseAssistantPdfExportResult {
  /** Make and save the file; `status` says how it went. Nothing is saved once the page has closed. */
  readonly exportAssistantPdf: (includeBirthDetails: boolean) => Promise<void>;
  readonly status: AssistantPdfStatus;
  /** Forget how the last file went. A file that is still being made goes on. */
  readonly reset: () => void;
  /** True when a chart is stored. Nothing else is needed. */
  readonly canExport: boolean;
}

interface ExportableChart {
  readonly stored: StoredChart;
  readonly sidereal: SiderealChart;
  readonly birth: ProcessedBirthData;
}

function exportable(stored: StoredChart | undefined): ExportableChart | null {
  const birth = stored?.birth_data as ProcessedBirthData | undefined;
  return stored?.sidereal_chart && birth ? { stored, sidereal: stored.sidereal_chart, birth } : null;
}

/**
 * What `prepare` makes of the stored chart, once that chart is as of today. On the
 * first visit of a new day the app is still refreshing it, and the refresh can also
 * land while `prepare` runs. Then the work was for an old chart, so start over.
 */
async function fromChartOfToday<Prepared>(
  chartId: string,
  prepare: (chart: ExportableChart) => Promise<Prepared>,
): Promise<Prepared> {
  await chartReanchorSettled(chartId);
  const chart = exportable(useChartLibraryStore.getState().charts[chartId]);
  if (!chart) throw new Error('The chart to export is no longer stored.');
  const prepared = await prepare(chart);
  await chartReanchorSettled(chartId);
  const isStillStored = useChartLibraryStore.getState().charts[chartId] === chart.stored;
  return isStillStored ? prepared : fromChartOfToday(chartId, prepare);
}

export function useAssistantPdfExport(): UseAssistantPdfExportResult {
  const { t } = useTranslation('report');
  const engineCtx = useOptionalChartEngine();
  const preferredAyanamsa = useAyanamsaStore((s) => s.ayanamsa);
  const todayDay = useDailyReferenceInstant(viewerTimeZone());
  const activeProfileId = useProfilesStore((s) => s.activeProfileId);
  const stored = selectPrimaryStoredChart(useChartLibraryStore((s) => s.charts), activeProfileId);
  const chartId = exportable(stored)?.stored.chart_id;

  const [status, setStatus] = useState<AssistantPdfStatus>({ kind: 'idle' });
  const lifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);

  const fileInput = async (
    { stored: chart, sidereal, birth }: ExportableChart,
    includeBirthDetails: boolean,
    signal: AbortSignal,
  ): Promise<AssistantFileInput> => {
    const ayanamsa = storedChartAyanamsa(chart, preferredAyanamsa);
    const profileKey = predictiveProfileKeyOf(chart, activeProfileId);
    const request = buildEnsurePredictiveInput(profileKey, birth, storedChartReferenceInstant(chart, todayDay), {}, ayanamsa);
    await ensurePredictiveForExport(engineCtx, request, signal, { requireProof: false }).catch((error: unknown) =>
      safeWarn('report.assistant_pdf_sky_facts_missing', error),
    );
    await whenRectificationRecordsHydrated();
    return assistantPdfInput({
      stored: chart,
      birth,
      record: useRectificationRecordsStore.getState().recordsByProfile[profileKey],
      chart: { ...sidereal, ...predictiveContextsFor(request) },
      ayanamsa,
      includeBirthDetails,
      t,
    });
  };

  const exportAssistantPdf = async (includeBirthDetails: boolean): Promise<void> => {
    const signal = lifetime.current?.signal;
    if (!signal || chartId === undefined) return;
    setStatus({ kind: 'working' });
    try {
      const input = await fromChartOfToday(chartId, (chart) => fileInput(chart, includeBirthDetails, signal));
      if (signal.aborted) return;
      const saved = await downloadAssistantPdf(input);
      setStatus({ kind: 'saved', isOutdated: saved.asOfDay < todayDay.slice(0, 'YYYY-MM-DD'.length), ...saved });
    } catch (error) {
      safeError('report.assistant_pdf_failed', error);
      setStatus({ kind: 'failed' });
    }
  };

  const reset = (): void => setStatus((now) => (now.kind === 'working' ? now : { kind: 'idle' }));

  return { exportAssistantPdf, status, reset, canExport: chartId !== undefined };
}
