import { predictiveRequestKey, usePredictiveStore, type EnsurePredictiveInput } from '@almamesh/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChartEngineContextValue } from '../../providers/chartEngineContext';
import { ensurePredictiveForExport, predictiveContextsFor } from '../predictiveForExport';

const INPUT: EnsurePredictiveInput = {
  profileKey: 'profile-1',
  datetimeUtc: '1990-01-15T12:00:00Z',
  latitude: 28.6139,
  longitude: 77.209,
  referenceInstant: '2026-06-09T12:00:00Z',
  utcOffsetMinutes: 330,
};

const contexts = { transit_context: { marker: 'sky' } };

function engineContext() {
  const engine = { computePredictive: vi.fn(async () => contexts) };
  const startBootstrap = vi.fn();
  const context = {
    engine,
    error: null,
    startBootstrap,
    reboot: vi.fn(),
    whenReady: vi.fn(async () => engine),
  } as unknown as ChartEngineContextValue;
  return { context, startBootstrap };
}

/** A result restored from a past session: complete, but without this boot's signed receipts. */
function restoreFacts(): void {
  usePredictiveStore.setState({
    status: 'ready',
    requestKey: predictiveRequestKey(INPUT),
    rawContexts: contexts as never,
  });
}

describe('ensurePredictiveForExport', () => {
  beforeEach(() => usePredictiveStore.getState().reset());

  it('uses restored facts without starting the engine when the file prints no receipts', async () => {
    restoreFacts();
    const { context, startBootstrap } = engineContext();
    await ensurePredictiveForExport(context, INPUT, new AbortController().signal, { requireProof: false });
    expect(startBootstrap).not.toHaveBeenCalled();
  });

  it('starts the engine for the same facts when the report must print fresh receipts', async () => {
    restoreFacts();
    const { context, startBootstrap } = engineContext();
    await ensurePredictiveForExport(context, INPUT, new AbortController().signal, { requireProof: true }).catch(
      () => undefined,
    );
    expect(startBootstrap).toHaveBeenCalled();
  });
});

describe('predictiveContextsFor', () => {
  beforeEach(() => usePredictiveStore.getState().reset());

  it('returns this chart\'s facts, and nothing for another chart or before they are ready', () => {
    expect(predictiveContextsFor(INPUT)).toBeUndefined();
    restoreFacts();
    expect(predictiveContextsFor(INPUT)).toBe(contexts);
    expect(predictiveContextsFor({ ...INPUT, profileKey: 'profile-2' })).toBeUndefined();
    expect(predictiveContextsFor(null)).toBeUndefined();
  });
});
