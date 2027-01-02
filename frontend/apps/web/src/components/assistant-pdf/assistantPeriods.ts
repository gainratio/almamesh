/**
 * What the file says about the chart's periods (dasha): one list per level, the current
 * period marked in each, with the month each one begins and ends.
 */
import type { MahaDashaPeriod, SiderealChart } from '@almamesh/browser/types';
import { monthOf, type SanitizedChart, type SanitizedDashas, type SanitizedMahaPeriod } from '@almamesh/llm';

import enPredictive from '../../locales/en/predictive.json';
import type { AssistantSection } from './types';

export interface PeriodsInput {
  readonly chart: SiderealChart;
  /** True when the birth date itself is in the file. Dating the past periods then reveals nothing more. */
  readonly hasBirthDetails: boolean;
}

type Period = { readonly lord: string; readonly start_month?: string; readonly end_month?: string };

/** What a planet stands for when it rules a period: the app's own words, from its page about periods. */
const PERIOD_THEMES: Readonly<Record<string, { readonly layman: string }>> = enPredictive.subperiod.core;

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

interface PeriodParts {
  readonly title: string;
  /** Absent in a chart that was saved before the engine dated them. */
  readonly rows: readonly Period[] | undefined;
  readonly current: Period | null;
}

/** "Sub-periods (...) of the rahu major period: mercury 2025-04 -> 2027-11 (current); ketu 2027-11 -> 2028-11" */
function partsLine({ title, rows, current }: PeriodParts, leaveOutPast: boolean): readonly string[] {
  if (!current) return [];
  const all = rows ?? [current];
  const now = all.findIndex(({ lord }) => lord === current.lord);
  const parts = all.map((row, index) => [row.lord, span(row), index === now && '(current)'].filter(Boolean).join(' '));
  return [`${title}: ${parts.slice(leaveOutPast ? now : 0).join('; ')}`];
}

function subPeriodLines(dashas: SanitizedDashas): readonly string[] {
  const { maha_dasha_sequence: majors, current_maha: major, current_antar: sub, current_pratyantar: subSub } = dashas;
  const subPeriods = majors.find(({ antar_sequence: rows }) => rows)?.antar_sequence;
  // The first major period began at birth, and the end of a past part of it would give away the birth month.
  const beganAtBirth = major?.lord === majors[0]?.lord;
  return [
    { title: `Sub-periods (antardasha) of the ${major?.lord} major period`, rows: subPeriods, current: sub },
    { title: `Sub-sub-periods (pratyantardasha) of the ${sub?.lord} sub-period`, rows: dashas.pratyantar_sequence, current: subSub },
  ].flatMap((level) => partsLine(level, beganAtBirth));
}

export function periodsSection({ dashas }: SanitizedChart, { chart, hasBirthDetails }: PeriodsInput): AssistantSection | null {
  if (!dashas) return null;
  const rows = dashas.maha_dasha_sequence;
  const dates = hasBirthDetails ? chart.dashas.maha_dasha_sequence.map(monthSpan) : rows.map(span);
  return {
    heading: 'Periods',
    lines: [
      'Major periods (mahadasha) in order, with the themes of the planet that rules each one. A planet has the same themes when it rules a sub-period.',
      ...(hasBirthDetails ? [] : ['Dates are left out for the past ones.']),
      ...rows.map((row, index) => majorPeriodLine(row, dates[index] ?? '')),
      ...subPeriodLines(dashas),
    ],
  };
}
