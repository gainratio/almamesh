import type { AyanamsaType, SiderealChart } from '@almamesh/browser/types';
import type { ProcessedBirthData } from '@almamesh/shared-types';
import type { StoredChart } from '@almamesh/store';
import type { TFunction } from 'i18next';

import type { AssistantBirthDetails } from '../components/assistant-pdf/types';
import { storedChartAnalysisInstant, viewerTimeZone } from './analysisInstant';
import type { DownloadAssistantPdfInput } from './downloadAssistantPdf';
import { predictiveReferenceInstant } from './predictive';
import { rectificationDelta } from './rectification';
import { ayanamsaDisplayName, buildPlaceString } from './reportData';

/** Written as digits, so an assistant reads the same date in every language. */
function birthDetailsOf(stored: StoredChart, birth: ProcessedBirthData): AssistantBirthDetails {
  const [date = '', clock = ''] = birth.birth_datetime_local.split('T');
  return {
    name: stored.person_name ?? '',
    date,
    time: clock.slice(0, 'HH:MM'.length),
    timeZone: birth.birth_location_details.timezone ?? '',
    place: buildPlaceString(birth),
  };
}

export interface AssistantPdfSource {
  readonly stored: StoredChart;
  readonly birth: ProcessedBirthData;
  /** The stored chart, with its sky and strength facts when they are ready. */
  readonly chart: SiderealChart;
  readonly ayanamsa: AyanamsaType;
  readonly includeBirthDetails: boolean;
  readonly t: TFunction<'report'>;
}

/** Everything the assistant file is made from, read from what is stored on this device. */
export function assistantPdfInput(source: AssistantPdfSource): DownloadAssistantPdfInput {
  const { stored, birth, chart, ayanamsa, includeBirthDetails, t } = source;
  const asOf = storedChartAnalysisInstant(stored);
  // The viewer's calendar day, like the as-of date in the file. In UTC, an evening's file would be named for tomorrow.
  const day = predictiveReferenceInstant(asOf.instant, viewerTimeZone()).slice(0, 'YYYY-MM-DD'.length);
  return {
    chart,
    asOf,
    ayanamsaName: ayanamsaDisplayName(ayanamsa),
    birthTime: { confidence: birth.birth_time_confidence, rectified: rectificationDelta(birth) !== null },
    ...(includeBirthDetails ? { birthDetails: birthDetailsOf(stored, birth) } : {}),
    t,
    fileBaseName: `almamesh-chart-for-ai-${day}`,
  };
}
