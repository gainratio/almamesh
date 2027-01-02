import type { AyanamsaType, SiderealChart } from '@almamesh/browser/types';
import { TIME_CONFIDENCE, type TimeConfidence } from '@almamesh/constants';
import type { ProcessedBirthData, RectificationRecord } from '@almamesh/shared-types';
import type { StoredChart } from '@almamesh/store';
import type { TFunction } from 'i18next';

import type { AssistantFileInput } from '../components/assistant-pdf/assistantFile';
import type { AssistantBirthDetails, AssistantBirthTime } from '../components/assistant-pdf/types';
import { storedChartAnalysisInstant } from './analysisInstant';
import { rectificationDelta } from './rectification';
import { ayanamsaDisplayName, buildPlaceString } from './reportData';

/** The day and the HH:MM clock the chart was calculated for. */
function localBirth({ birth_datetime_local }: ProcessedBirthData): { readonly date: string; readonly clock: string } {
  const [date = '', time = ''] = birth_datetime_local.split('T');
  return { date, clock: time.slice(0, 'HH:MM'.length) };
}

function isTimeConfidence(value: string | undefined): value is TimeConfidence {
  return value !== undefined && value in TIME_CONFIDENCE;
}

/** Where the time in this chart came from. The wizard leaves a record of the time it chose; a change by hand leaves none. */
function birthTimeOf(birth: ProcessedBirthData, record: RectificationRecord | undefined): AssistantBirthTime {
  const confidence = birth.birth_time_confidence;
  if (record?.rectifiedTime === localBirth(birth).clock) return 'fitted';
  if (confidence === 'unknown') return 'unknown';
  if (rectificationDelta(birth) !== null) return 'changed';
  return isTimeConfidence(confidence) ? confidence : 'unrecorded';
}

/** Written as digits, so an assistant reads the same date in every language. */
function birthDetailsOf(stored: StoredChart, birth: ProcessedBirthData): AssistantBirthDetails {
  const { date, clock } = localBirth(birth);
  return {
    name: stored.person_name ?? '',
    date,
    time: clock,
    timeZone: birth.birth_location_details.timezone ?? '',
    place: buildPlaceString(birth),
  };
}

export interface AssistantPdfSource {
  readonly stored: StoredChart;
  readonly birth: ProcessedBirthData;
  /** The person's record from the birth-time wizard, when they have one. */
  readonly record?: RectificationRecord;
  /** The stored chart, with its sky and strength facts when they are ready. */
  readonly chart: SiderealChart;
  readonly ayanamsa: AyanamsaType;
  readonly includeBirthDetails: boolean;
  readonly t: TFunction<'report'>;
}

/** Everything the assistant file is made from, read from what is stored on this device. */
export function assistantPdfInput(source: AssistantPdfSource): AssistantFileInput {
  const { stored, birth, record, chart, ayanamsa, includeBirthDetails, t } = source;
  return {
    chart,
    asOf: storedChartAnalysisInstant(stored),
    ayanamsaName: ayanamsaDisplayName(ayanamsa),
    birthTime: birthTimeOf(birth, record),
    ...(includeBirthDetails ? { birthDetails: birthDetailsOf(stored, birth) } : {}),
    t,
  };
}
