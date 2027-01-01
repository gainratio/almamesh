/**
 * predictiveForExport: get a chart's sky and strength facts ready before a PDF is
 * made from them. Shared by the report PDF and the PDF for an AI assistant.
 */
import {
  predictiveRequestKey,
  usePredictiveStore,
  type EnsurePredictiveInput,
} from '@almamesh/store';

import type { ChartEngineContextValue } from '../providers/chartEngineContext';
import { waitForPredictiveFacts } from './predictiveWait';
import { resolveReadyEngine } from './resolveReadyEngine';

type PredictiveSnapshot = ReturnType<typeof usePredictiveStore.getState>;

/** The engine's own contexts for exactly this request, or undefined when they are not ready. */
export function predictiveContextsFor(
  input: EnsurePredictiveInput | null,
): PredictiveSnapshot['rawContexts'] {
  const { status, requestKey, rawContexts } = usePredictiveStore.getState();
  const isThisChart = input !== null && requestKey === predictiveRequestKey(input);
  return isThisChart && status === 'ready' ? rawContexts : undefined;
}

/**
 * Wait on an already-in-flight `expectedKey` compute, exiting immediately if
 * the store settles, resets to `'idle'`, or gets preempted by another key.
 */
async function awaitInFlightKey(expectedKey: string, signal: AbortSignal): Promise<void> {
  const inFlightState = (): 'pending' | 'ready' | 'error' => {
    const snap = usePredictiveStore.getState();
    if (snap.requestKey !== expectedKey || snap.status === 'idle') return 'error';
    if (snap.status === 'ready') return 'ready';
    if (snap.status === 'error') return 'error';
    return 'pending';
  };
  await waitForPredictiveFacts({
    state: inFlightState,
    subscribe: usePredictiveStore.subscribe,
    signal,
    onWaiting: () => {},
  });
}

/** Facts restored from a past session carry no receipts signed by this boot's key. */
function lacksBootProof(snap: PredictiveSnapshot): boolean {
  return (
    snap.rawContexts !== undefined &&
    (!snap.rawContexts.domain_strength_receipts || !snap.rawContexts.strength_signer_public_key)
  );
}

export interface PredictiveExportOptions {
  /** True when the file prints strength figures checked against this boot's signed receipts. */
  readonly requireProof: boolean;
}

/**
 * Ensure the deterministic predictive superset is computed for this exact chart
 * + reference instant before assembling a PDF, whenever an on-device engine
 * provider is mounted. Preemption-safe and abort-safe.
 */
export async function ensurePredictiveForExport(
  engineCtx: ChartEngineContextValue | null,
  predictiveInput: EnsurePredictiveInput | null,
  signal: AbortSignal,
  { requireProof }: PredictiveExportOptions,
): Promise<void> {
  if (!predictiveInput || !engineCtx || signal.aborted) return;
  const needsBootProofRefresh = (snap: PredictiveSnapshot): boolean => requireProof && lacksBootProof(snap);
  const expectedKey = predictiveRequestKey(predictiveInput);
  const initial = usePredictiveStore.getState();
  if (
    initial.requestKey === expectedKey &&
    initial.status === 'ready' &&
    !needsBootProofRefresh(initial)
  ) {
    return;
  }

  if (initial.requestKey === expectedKey && initial.status === 'loading') {
    await awaitInFlightKey(expectedKey, signal);
  }
  if (signal.aborted) return;

  const afterWait = usePredictiveStore.getState();
  if (
    afterWait.requestKey === expectedKey &&
    (afterWait.status === 'error' ||
      (afterWait.status === 'ready' && !needsBootProofRefresh(afterWait)))
  ) {
    return;
  }

  engineCtx.startBootstrap?.();
  const engine = await resolveReadyEngine(engineCtx);
  if (signal.aborted) return;

  const afterBoot = usePredictiveStore.getState();
  if (
    afterBoot.requestKey === expectedKey &&
    afterBoot.status === 'ready' &&
    !needsBootProofRefresh(afterBoot)
  ) {
    return;
  }
  if (afterBoot.requestKey === expectedKey && afterBoot.status === 'loading') {
    await awaitInFlightKey(expectedKey, signal);
    const afterSecondWait = usePredictiveStore.getState();
    if (
      afterSecondWait.requestKey !== expectedKey ||
      afterSecondWait.status === 'error' ||
      (afterSecondWait.status === 'ready' && !needsBootProofRefresh(afterSecondWait))
    ) {
      return;
    }
  }
  await usePredictiveStore.getState().ensurePredictive(engine, predictiveInput, { requireProof });
}
