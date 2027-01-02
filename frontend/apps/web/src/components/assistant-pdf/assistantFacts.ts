/**
 * The facts half of the file. Every value is one the engine emitted; nothing is
 * computed here. Planets, periods, yogas, transits and strengths come from the
 * same facts block the in-app AI reads, and `sanitizeChartForLlm` has already
 * reduced its dates to months. The engine's raw chart is read only for values
 * that carry no date or place.
 */
import type { MahaDashaPeriod, SiderealChart } from '@almamesh/browser/types';
import {
  buildChartFactsBlock,
  monthOf,
  predictiveFacts,
  type SanitizedChart,
  type SanitizedMahaPeriod,
} from '@almamesh/llm';

import { cuspInfo } from '../../lib/lagnaCusp';
import enPredictive from '../../locales/en/predictive.json';
import { yogasSection } from './assistantYogas';
import type { AssistantBirthTime, AssistantSection } from './types';

export interface AssistantFactsInput {
  readonly chart: SiderealChart;
  readonly ayanamsaName: string;
  readonly birthTime: AssistantBirthTime;
  /** True when the birth date itself is in the file, so a date that would reveal it has nothing left to reveal. */
  readonly hasBirthDetails: boolean;
}

/** Already in the facts block: D1 as the planets, D9 as the Navamsa. */
const CHARTS_IN_FACTS_BLOCK: ReadonlySet<string> = new Set(['D1', 'D9']);

/** What a planet stands for when it rules a period: the app's own words, from its page about periods. */
const PERIOD_THEMES: Readonly<Record<string, { readonly layman: string }>> = enPredictive.subperiod.core;

/** An engine figure that looks like something it is not, explained for a reader who cannot ask the engine. */
const BINDUS_ADD_UP =
  'The bindus of a life area are added up over all its houses. Compare the strength bands of two life areas, not their bindus.';

const NO_ASPECTS = 'Not in this file: aspects (drishti) between the planets of the birth chart.';
const NO_SKY_FACTS =
  'Not in this file: current transits, strength figures, divisional charts other than D9, and life-area notes. They could not be calculated when the file was made.';

/**
 * What an unsure birth time does to the dates: the Moon moves at most 15.4° a day, and 13°20′ of that
 * is one whole period of at most 20 years, so 15 minutes are at most 3 months and an hour is at most a year.
 */
const BIRTH_TIME_LINES: Readonly<Record<AssistantBirthTime, string>> = {
  exact: 'Birth time: given as exact',
  approximate: 'Birth time: given as right to within 15 minutes, so a period date can be up to 3 months off',
  rough:
    'Birth time: given as right to within 1 hour, so a period date can be up to a year off and the ascendant can be in another sign',
  unknown:
    'Birth time: not known. The chart uses a stand-in, 12:00 noon unless another time was set by hand, so the ascendant, the houses and the position of the Moon may be wrong, and every period can begin years earlier or later than the date given here.',
  fitted:
    'Birth time: chosen in AlmaMesh as the best fit to dated life events. Treat the ascendant, the houses and the period dates as a best fit too.',
  changed:
    'Birth time: changed by hand after it was first entered. How exact the new time is was not recorded, so treat the ascendant, the houses and the period dates as uncertain.',
  unrecorded: 'Birth time: no accuracy recorded',
};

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
      BIRTH_TIME_LINES[input.birthTime],
      NO_ASPECTS,
      facts.predictive ? BINDUS_ADD_UP : NO_SKY_FACTS,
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

/** Vimshopaka stays out: the engine counts only a planet's own signs in it, so an exalted planet gets 0. */
function timingSection({ predictive }: SanitizedChart): AssistantSection | null {
  const facts = predictiveFacts({
    ...predictive,
    ...(predictive?.vargas && { vargas: { ...predictive.vargas, vimshopaka: [] } }),
  });
  return facts ? { heading: 'Current sky, strengths and life areas', lines: facts.split('\n') } : null;
}

function housesSection({ houses, planets }: SanitizedChart): AssistantSection {
  return { heading: 'Houses', lines: Object.values(houses).map((house) => houseLine(house, planets)) };
}

type Period = { readonly lord: string; readonly start_month?: string; readonly end_month?: string };

function span({ start_month: start, end_month: end }: Period): string {
  return start && end ? `${start} -> ${end}` : '';
}

/** The engine's own dates, cut to the month like every other date in the file. */
function monthSpan({ start_date: start, end_date: end }: MahaDashaPeriod): string {
  return `${monthOf(start)} -> ${monthOf(end)}`;
}

/** "past", "current" or "future". The rounded years after it would compete with the dates beside it. */
function stage({ status }: SanitizedMahaPeriod): string {
  return status.replace(/ \(.*\)$/, '');
}

function majorPeriodLine(row: SanitizedMahaPeriod, dates: string): string {
  const themes = PERIOD_THEMES[row.lord]?.layman;
  return `- ${row.lord}: ${[dates, stage(row)].filter(Boolean).join(', ')}.${themes ? ` Themes: ${themes}` : ''}`;
}

function majorPeriodsSection({ dashas }: SanitizedChart, input: AssistantFactsInput): AssistantSection | null {
  if (!dashas) return null;
  const rows = dashas.maha_dasha_sequence;
  const dates = input.hasBirthDetails ? input.chart.dashas.maha_dasha_sequence.map(monthSpan) : rows.map(span);
  // The first row starts at birth, so its past sub-periods would pin down the birth month.
  // The facts block still lists that period's current and remaining sub-periods.
  const current = rows.slice(1).find((row) => row.antar_sequence);
  const subPeriods = current?.antar_sequence?.map((row) => `${row.lord} ${span(row)}`).join('; ');
  return {
    heading: 'All major periods',
    lines: [
      'Major periods (mahadasha) in order, with the themes of the planet that rules each one. A planet has the same themes when it rules a sub-period.',
      ...(input.hasBirthDetails ? [] : ['Dates are left out for the past ones.']),
      ...rows.map((row, index) => majorPeriodLine(row, dates[index] ?? '')),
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

export function assistantFacts(facts: SanitizedChart, input: AssistantFactsInput): readonly AssistantSection[] {
  return [
    methodSection(input, facts),
    ascendantSection(facts),
    birthChartSection(facts),
    yogasSection(facts),
    housesSection(facts),
    majorPeriodsSection(facts, input),
    divisionalChartsSection(input.chart),
    signStrengthSection(input.chart),
    timingSection(facts),
  ].filter((section) => section !== null);
}
