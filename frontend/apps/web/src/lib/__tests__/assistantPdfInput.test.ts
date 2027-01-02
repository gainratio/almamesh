/**
 * What the file says about the birth time has to be true of the chart, whichever
 * way that time got there. The birth data here comes out of the store's own
 * adapter, so it has the shape that onboarding, Settings and the wizard save.
 */
import type { ProcessedBirthData, RectificationCandidate, RectificationRecord, RectificationResult } from '@almamesh/shared-types';
import { buildRectificationRecord, siderealChartToChartData, type BirthMeta, type StoredChart } from '@almamesh/store';
import { describe, expect, it } from 'vitest';

import type { AssistantFileInput } from '../../components/assistant-pdf/assistantFile';
import { ASSISTANT_CHART, ASSISTANT_INPUT } from '../../test/assistantFixtures';
import { assistantPdfInput } from '../assistantPdfInput';

const ENTERED: BirthMeta = {
  name: 'Reference Native',
  location_name: 'Delhi',
  date: '1990-01-15',
  time: '17:30',
  latitude: 28.6139,
  longitude: 77.209,
  timezone: 'Asia/Kolkata',
};

/** What the wizard saves when the person confirms a time that fits their life events. */
function confirmedInWizard(representativeTimeLocal: string): RectificationRecord {
  return buildRectificationRecord({
    profileId: 'profile-1',
    result: { mode: 'window', band: 'clear', margin: 0.4, recordedTimeSign: 'gemini' } as unknown as RectificationResult,
    candidate: { ascendantSign: 'gemini', representativeTimeLocal } as RectificationCandidate,
    originalTime: ENTERED.time,
    structuredEventIds: ['event-1', 'event-2'],
    confirmedAt: Date.parse('2026-06-01T00:00:00Z'),
  });
}

function inputFor(saved: Partial<BirthMeta>, record?: RectificationRecord, includeBirthDetails = false): AssistantFileInput {
  const chartData = siderealChartToChartData(ASSISTANT_CHART, { ...ENTERED, ...saved }, '2026-06-09T12:00:00Z');
  const stored = { ...chartData, person_name: ENTERED.name, is_primary: true, sidereal_chart: ASSISTANT_CHART } as StoredChart;
  const birth = chartData.birth_data as ProcessedBirthData;
  const { t } = ASSISTANT_INPUT;
  return assistantPdfInput({ stored, birth, record, chart: ASSISTANT_CHART, ayanamsa: 'LAHIRI', includeBirthDetails, t });
}

describe('assistantPdfInput', () => {
  it.each(['exact', 'approximate', 'rough', 'unknown'] as const)('passes on that the time was given as %s', (timeConfidence) => {
    expect(inputFor({ timeConfidence }).birthTime).toBe(timeConfidence);
  });

  it('says so when a chart was saved before the app asked', () => {
    expect(inputFor({}).birthTime).toBe('unrecorded');
  });

  it('calls a time a fit to life events only when the wizard chose it', () => {
    expect(inputFor({ rectifiedTime: '17:45' }, confirmedInWizard('17:45')).birthTime).toBe('fitted');
  });

  it('calls a time changed by hand in Settings exactly that', () => {
    expect(inputFor({ rectifiedTime: '17:13', timeConfidence: 'exact' }).birthTime).toBe('changed');
  });

  it('no longer calls it a fit once the person has changed the wizard\'s time by hand', () => {
    expect(inputFor({ rectifiedTime: '17:50' }, confirmedInWizard('17:45')).birthTime).toBe('changed');
  });

  it('keeps an unknown time unknown when the person only tries another one by hand', () => {
    expect(inputFor({ time: '12:00', rectifiedTime: '14:30', timeConfidence: 'unknown' }).birthTime).toBe('unknown');
  });

  it('gives the time the chart uses, not the one first entered, and only when asked for the birth details', () => {
    const changed = { rectifiedTime: '17:13', timeConfidence: 'exact' } as const;
    expect(inputFor(changed, undefined, true).birthDetails).toEqual({
      name: 'Reference Native',
      date: '1990-01-15',
      time: '17:13',
      timeZone: 'Asia/Kolkata',
      place: 'Delhi',
    });
    expect(inputFor(changed)).not.toHaveProperty('birthDetails');
  });
});
