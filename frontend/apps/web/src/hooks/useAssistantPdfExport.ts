/**
 * useAssistantPdfExport: make the PDF a person hands to their own AI assistant.
 *
 * Like the report export it reads stored values only, so it works offline, with no
 * AI set up and no written reading. It waits for the chart's sky and strength
 * facts when the engine can calculate them; without them the file is still made
 * and says what is missing.
 */
import { safeError, safeWarn, type ProcessedBirthData } from '@almamesh/shared-types';
import { useAyanamsaStore, useChartLibraryStore, useProfilesStore } from '@almamesh/store';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { storedChartReferenceInstant, viewerTimeZone } from '../lib/analysisInstant';
import { assistantPdfInput } from '../lib/assistantPdfInput';
import { downloadAssistantPdf } from '../lib/downloadAssistantPdf';
import {
  buildEnsurePredictiveInput,
  predictiveProfileKeyOf,
  selectPrimaryStoredChart,
  storedChartAyanamsa,
} from '../lib/predictive';
import { ensurePredictiveForExport, predictiveContextsFor } from '../lib/predictiveForExport';
import { useOptionalChartEngine } from '../providers/chartEngineContext';
import { useDailyReferenceInstant } from './useDailyReferenceInstant';

export type AssistantPdfStatus = 'idle' | 'working' | 'failed';

export interface UseAssistantPdfExportResult {
  /** Make and save the file. Resolves true once it is saved, false if it failed or the page closed. */
  readonly exportAssistantPdf: (includeBirthDetails: boolean) => Promise<boolean>;
  readonly status: AssistantPdfStatus;
  /** True when a chart is stored. Nothing else is needed. */
  readonly canExport: boolean;
}

export function useAssistantPdfExport(): UseAssistantPdfExportResult {
  const { t } = useTranslation('report');
  const engineCtx = useOptionalChartEngine();
  const preferredAyanamsa = useAyanamsaStore((s) => s.ayanamsa);
  const todayDay = useDailyReferenceInstant(viewerTimeZone());
  const activeProfileId = useProfilesStore((s) => s.activeProfileId);
  const stored = selectPrimaryStoredChart(useChartLibraryStore((s) => s.charts), activeProfileId);
  const sidereal = stored?.sidereal_chart;
  const birth = stored?.birth_data as ProcessedBirthData | undefined;

  const [status, setStatus] = useState<AssistantPdfStatus>('idle');
  const lifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);

  const exportAssistantPdf = useCallback(
    async (includeBirthDetails: boolean): Promise<boolean> => {
      const signal = lifetime.current?.signal;
      if (!stored || !sidereal || !birth || !signal || signal.aborted) return false;
      setStatus('working');
      const ayanamsa = storedChartAyanamsa(stored, preferredAyanamsa);
      const request = buildEnsurePredictiveInput(
        predictiveProfileKeyOf(stored, activeProfileId),
        birth,
        storedChartReferenceInstant(stored, todayDay),
        {},
        ayanamsa,
      );
      try {
        await ensurePredictiveForExport(engineCtx, request, signal, { requireProof: false }).catch((error: unknown) =>
          safeWarn('report.assistant_pdf_sky_facts_missing', error),
        );
        if (signal.aborted) return false;
        const chart = { ...sidereal, ...predictiveContextsFor(request) };
        await downloadAssistantPdf(assistantPdfInput({ stored, birth, chart, ayanamsa, includeBirthDetails, t }));
      } catch (error) {
        safeError('report.assistant_pdf_failed', error);
        setStatus('failed');
        return false;
      }
      setStatus('idle');
      return true;
    },
    [stored, sidereal, birth, preferredAyanamsa, activeProfileId, todayDay, engineCtx, t],
  );

  return { exportAssistantPdf, status, canExport: Boolean(sidereal && birth) };
}
