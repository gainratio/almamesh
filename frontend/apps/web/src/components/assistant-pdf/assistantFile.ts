/**
 * Builds the "PDF for an AI assistant" as plain data: what the person reads and the
 * questions they can copy, then the instructions for the assistant and the chart facts.
 * `birthDetails` is the only input that names the person, so a caller that does
 * not pass it cannot put a name or birth detail in the file.
 */
import type { SiderealChart } from '@almamesh/browser/types';
import { sanitizeChartForLlm, type AnalysisInstant, type SanitizedChart } from '@almamesh/llm';
import type { TFunction } from 'i18next';

import { signName } from '../../lib/predictiveEventCopy';
import { assistantFacts } from './assistantFacts';
import { assistantRules } from './assistantRules';
import { ASSISTANT_QUESTIONS } from './questions';
import type { AssistantBirthDetails, AssistantBirthTime, AssistantFile, AssistantSection } from './types';

export interface AssistantFileInput {
  readonly chart: SiderealChart;
  readonly asOf: AnalysisInstant;
  readonly ayanamsaName: string;
  readonly birthTime: AssistantBirthTime;
  readonly birthDetails?: AssistantBirthDetails;
  readonly t: TFunction<'report'>;
}

function birthDetailsSection(details: AssistantBirthDetails, birthTime: AssistantBirthTime): AssistantSection {
  const { time } = details;
  const rows: readonly (readonly [label: string, value: string])[] = [
    ['Name', details.name],
    ['Birth date', details.date],
    ['Birth time', birthTime === 'unknown' ? `not known, the chart uses ${time} as a stand-in` : time],
    ['Time zone', details.timeZone],
    ['Birth place', details.place],
  ];
  return {
    heading: 'Birth details',
    lines: rows.filter(([, value]) => value !== '').map(([label, value]) => `${label}: ${value}`),
  };
}

/** "almamesh-for-ai-leo-rising-sagittarius-moon-2027-01-01": tells two people's files apart without a name. */
function baseNameOf({ lagna, planets, as_of }: SanitizedChart, { birthTime, birthDetails }: AssistantFileInput): string {
  const rising = birthTime === 'unknown' ? [] : [lagna.sign, 'rising'];
  const details = birthDetails ? ['with-birth-details'] : [];
  return ['almamesh-for-ai', ...rising, planets.moon.sign, 'moon', as_of.date, ...details].join('-').toLowerCase();
}

/** The same signs and day for the person to read, as the first line of the file. */
function chartLine({ lagna, planets, as_of }: SanitizedChart, { t, birthTime }: AssistantFileInput): string {
  const moon = signName(t, planets.moon.sign.toLowerCase());
  const { date } = as_of;
  if (birthTime === 'unknown') return t('assistant_file.chart_without_time', { moon, date });
  return t('assistant_file.chart', { rising: signName(t, lagna.sign.toLowerCase()), moon, date });
}

function personSection(facts: SanitizedChart, input: AssistantFileInput): AssistantSection {
  const { t, birthDetails } = input;
  return {
    heading: t('assistant_file.for_you'),
    lines: [
      chartLine(facts, input),
      t('assistant_file.what'),
      t('assistant_file.how'),
      t(birthDetails ? 'assistant_file.contents_identified' : 'assistant_file.contents_private'),
      t('assistant_file.not_listed'),
      ...(facts.predictive ? [] : [t('assistant_file.missing_sky')]),
    ],
  };
}

export function buildAssistantFile(input: AssistantFileInput): AssistantFile {
  const { t, birthDetails, birthTime } = input;
  const facts = sanitizeChartForLlm(input.chart, input.asOf);
  return {
    baseName: baseNameOf(facts, input),
    asOfDay: facts.as_of.date,
    hasSkyFacts: facts.predictive !== undefined,
    title: t('assistant_file.title'),
    sections: [
      personSection(facts, input),
      {
        heading: t('assistant_file.questions_heading'),
        lines: ASSISTANT_QUESTIONS.map((key, index) => `${index + 1}. ${t(`assistant_file.questions.${key}`)}`),
      },
      { heading: 'Instructions for the assistant', lines: assistantRules(birthTime, birthDetails !== undefined) },
      ...(birthDetails ? [birthDetailsSection(birthDetails, birthTime)] : []),
      ...assistantFacts(facts, { ...input, hasBirthDetails: birthDetails !== undefined }),
    ],
  };
}
