/**
 * The facts half of the file. Every value is one the engine emitted; nothing is
 * computed here. Planets, periods, yogas, transits and strengths come from the
 * same facts block the in-app AI reads, and `sanitizeChartForLlm` has already
 * reduced its dates to months. The engine's raw chart is read only for values
 * that carry no date or place.
 */
import type { SiderealChart } from '@almamesh/browser/types';
import { TIME_CONFIDENCE, timeConfidenceMargin, type TimeConfidence } from '@almamesh/constants';
import {
  buildChartFactsBlock,
  predictiveFacts,
  sanitizeChartForLlm,
  type AnalysisInstant,
  type SanitizedChart,
  type SanitizedMahaPeriod,
} from '@almamesh/llm';

import { cuspInfo } from '../../lib/lagnaCusp';
import { yogasSection } from './assistantYogas';
import type { AssistantBirthTime, AssistantSection } from './types';

export interface AssistantFactsInput {
  readonly chart: SiderealChart;
  readonly asOf: AnalysisInstant;
  readonly ayanamsaName: string;
  readonly birthTime: AssistantBirthTime;
}

/** Already in the facts block: D1 as the planets, D9 as the Navamsa. */
const CHARTS_IN_FACTS_BLOCK: ReadonlySet<string> = new Set(['D1', 'D9']);

/** Two engine figures that look like something they are not, explained for a reader who cannot ask the engine. */
const EASILY_MISREAD: readonly string[] = [
  'Vimshopaka bala counts only the charts where a planet is in its own sign. A 0 does not mean that the planet has no strength.',
  'The bindus of a life area are added up over all its houses. Compare the strength bands of two life areas, not their bindus.',
];

const NOT_CALCULATED_YET =
  'Not in this file: current transits, strength figures, divisional charts other than D9, and life-area notes. They had not been calculated when the file was made.';

function isTimeConfidence(value: string | undefined): value is TimeConfidence {
  return value !== undefined && value in TIME_CONFIDENCE;
}

function birthTimeLine({ confidence, rectified }: AssistantBirthTime): string {
  if (rectified) {
    return 'The birth time was adjusted in AlmaMesh to fit dated life events. Treat the ascendant and the houses as a best fit.';
  }
  if (!isTimeConfidence(confidence)) return 'Birth time: no accuracy recorded';
  const margin = timeConfidenceMargin(confidence);
  if (margin === null) return 'Birth time: not known, so the ascendant and every house number are uncertain';
  return margin === 0
    ? 'Birth time: given as exact'
    : `Birth time: given as right to within about ${margin} minutes`;
}

function engineLines({ snapshot }: SiderealChart): readonly string[] {
  if (!snapshot) return ['Engine: AlmaMesh, version not recorded'];
  return [
    `Lunar nodes (rahu and ketu): ${snapshot.node_type}`,
    `Engine: AlmaMesh ${snapshot.engine_version}, ephemeris ${snapshot.ephemeris_file}`,
  ];
}

function methodSection(input: AssistantFactsInput, facts: SanitizedChart): AssistantSection {
  return {
    heading: 'How this chart was calculated',
    lines: [
      `Zodiac: sidereal, ${input.ayanamsaName} ayanamsa`,
      'House system: whole sign (each house is one whole sign, counted from the ascendant)',
      ...engineLines(input.chart),
      `As-of date: ${facts.as_of.date}. "Current", "now" and "remaining" in this file are measured from this date. Dates are written year-month.`,
      birthTimeLine(input.birthTime),
      ...(facts.predictive ? EASILY_MISREAD : [NOT_CALCULATED_YET]),
    ],
  };
}

function ascendantSection({ lagna }: SanitizedChart): AssistantSection {
  const edge = cuspInfo(lagna.sign, lagna.sign_degrees, undefined, lagna);
  const warning = edge
    ? [
        `Close to a sign edge: the ascendant is ${edge.degrees.toFixed(1)}° from ${edge.neighbourSign}. It moves about 1° every 4 minutes, so a small error in the birth time could change the ascendant to ${edge.neighbourSign} and every house number in this file.`,
      ]
    : [];
  return {
    heading: 'Ascendant',
    lines: [
      `Ascendant: ${lagna.sign} ${lagna.sign_degrees.toFixed(2)}°, nakshatra ${lagna.nakshatra} pada ${lagna.nakshatra_pada} (lord ${lagna.nakshatra_lord})`,
      ...warning,
    ],
  };
}

function houseLine(house: SiderealChart['houses'][string], planets: SanitizedChart['planets']): string {
  const occupants = Object.values(planets)
    .filter((planet) => planet.house === house.house)
    .map((planet) => planet.name);
  const lordHouse = planets[house.sign_lord]?.house;
  const lord = lordHouse === undefined ? house.sign_lord : `${house.sign_lord} (in house ${lordHouse})`;
  return `- House ${house.house}: ${house.sign}, lord ${lord}, planets: ${occupants.join(', ') || 'none'}`;
}

/** The facts block without its timing part and its yogas, which have sections of their own here. */
function birthChartSection(facts: SanitizedChart): AssistantSection {
  const { predictive: _timing, ...natal } = facts;
  return { heading: 'Planets and periods', lines: buildChartFactsBlock({ ...natal, yogas: [] }).split('\n') };
}

function timingSection({ predictive }: SanitizedChart): AssistantSection | null {
  const facts = predictiveFacts(predictive);
  return facts ? { heading: 'Current sky, strengths and life areas', lines: facts.split('\n') } : null;
}

function housesSection({ houses, planets }: SanitizedChart): AssistantSection {
  return { heading: 'Houses', lines: Object.values(houses).map((house) => houseLine(house, planets)) };
}

type Period = { readonly lord: string; readonly start_month?: string; readonly end_month?: string };

function span({ start_month: start, end_month: end }: Period): string {
  return start && end ? `${start} -> ${end}` : '';
}

/** "past", "current" or "future". The rounded years after it would compete with the dates beside it. */
function stage({ status }: SanitizedMahaPeriod): string {
  return status.replace(/ \(.*\)$/, '');
}

function majorPeriodsSection({ dashas }: SanitizedChart): AssistantSection | null {
  if (!dashas) return null;
  const rows = dashas.maha_dasha_sequence;
  // The first row starts at birth, so its past sub-periods would pin down the birth month.
  // The facts block still lists that period's current and remaining sub-periods.
  const current = rows.slice(1).find((row) => row.antar_sequence);
  const subPeriods = current?.antar_sequence?.map((row) => `${row.lord} ${span(row)}`).join('; ');
  return {
    heading: 'All major periods',
    lines: [
      'Major periods (mahadasha) in order. Dates are left out for the past ones.',
      ...rows.map((row) => `- ${row.lord}: ${[span(row), stage(row)].filter(Boolean).join(', ')}`),
      ...(subPeriods ? [`Sub-periods (antardasha) of the ${current?.lord} major period: ${subPeriods}`] : []),
    ],
  };
}

function divisionalChartsSection({ varga_context_full: vargas }: SiderealChart): AssistantSection | null {
  if (!vargas) return null;
  const charts = Object.values(vargas.charts)
    .filter(({ chart }) => !CHARTS_IN_FACTS_BLOCK.has(chart))
    .sort((a, b) => Number(a.chart.slice(1)) - Number(b.chart.slice(1)));
  return {
    heading: 'Divisional charts',
    lines: charts.map(({ chart, lagna_sign: lagna, placements }) =>
      [`- ${chart}: lagna ${lagna}`, ...Object.values(placements).map((p) => `${p.graha} ${p.sign}`)].join('; '),
    ),
  };
}

function signStrengthSection({ strength_context: strength }: SiderealChart): AssistantSection | null {
  if (!strength) return null;
  const bindus = Object.entries(strength.ashtakavarga.sarva.bindus);
  return {
    heading: 'Strength by sign',
    lines: [`Sarvashtakavarga bindus: ${bindus.map(([sign, count]) => `${sign} ${count}`).join(', ')}`],
  };
}

export function assistantFacts(input: AssistantFactsInput): readonly AssistantSection[] {
  const facts = sanitizeChartForLlm(input.chart, input.asOf);
  return [
    methodSection(input, facts),
    ascendantSection(facts),
    birthChartSection(facts),
    yogasSection(facts),
    housesSection(facts),
    majorPeriodsSection(facts),
    divisionalChartsSection(input.chart),
    signStrengthSection(input.chart),
    timingSection(facts),
  ].filter((section) => section !== null);
}
