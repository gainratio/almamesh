import { predictiveRequestKey, usePredictiveStore, type EnsurePredictiveInput, type StoredChart } from '@almamesh/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChartEngineContextValue } from '../../providers/chartEngineContext';
import { ensurePredictiveForExport, predictiveContextsFor, predictiveInputFor } from '../predictiveForExport';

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

describe('predictiveInputFor', () => {
  const FALLBACK = { profileId: 'on-screen', day: '2027-01-01T00:00:00Z', ayanamsa: 'LAHIRI' } as const;

  function storedChart({ timezone, ...recorded }: { readonly timezone?: string } & Partial<StoredChart>): StoredChart {
    const { datetimeUtc, latitude, longitude } = INPUT;
    const birth_data = { birth_datetime_utc: datetimeUtc, birth_location_details: { latitude, longitude, timezone } };
    return { chart_id: 'chart-1', birth_data, ...recorded } as unknown as StoredChart;
  }

  it('asks for the person, the moment and the ayanamsa that the stored chart itself has', () => {
    const snapshot = { reference_date: INPUT.referenceInstant, ayanamsa: 'RAMAN' };
    const sidereal_chart = { snapshot } as StoredChart['sidereal_chart'];
    const stored = storedChart({ timezone: 'Asia/Kolkata', profile_id: 'profile-1', sidereal_chart });
    expect(predictiveInputFor(stored, FALLBACK)).toEqual({ ...INPUT, ayanamsaType: 'RAMAN' });
  });

  it("uses the page's own for what an old chart does not record", () => {
    const expected = { ...INPUT, profileKey: 'on-screen', referenceInstant: FALLBACK.day };
    expect(predictiveInputFor(storedChart({ timezone: 'Asia/Kolkata' }), FALLBACK)).toEqual(expected);
  });

  it('asks for nothing when the birthplace has no time zone', () => {
    expect(predictiveInputFor(storedChart({}), FALLBACK)).toBeNull();
  });
});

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
