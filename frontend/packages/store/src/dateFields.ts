/**
 * What three date fields (day, month, year) hold: a real day, or the one thing to fix.
 *
 * A day is text, YYYY-MM-DD, from here to the chart engine. There is no `Date` object in
 * between, so no time zone can move it to the day before or after.
 */

export const DATE_PARTS = ['day', 'month', 'year'] as const;
export type DatePart = (typeof DATE_PARTS)[number];

/** The fields as typed: digits for the day and the year, '1' to '12' for the month. */
export type DateFields = Readonly<Record<DatePart, string>>;

export type DateProblem = 'missing' | 'year_digits' | 'too_early' | 'no_such_day' | 'future';

export type DateReading =
  | { readonly isoDay: string; readonly problem: null }
  | { readonly isoDay: ''; readonly problem: DateProblem };

/** The planet tables (DE421) begin in July 1899, so this is the first whole year a chart can have. */
export const FIRST_YEAR = 1900;

/** How many digits each typed field takes. */
export const DAY_DIGITS = 2;
export const YEAR_DIGITS = 4;

/** The clock furthest ahead on Earth, UTC+14. */
const FURTHEST_AHEAD_MS = 14 * 60 * 60 * 1000;

/** The first of the Unicode digits ०–९. */
const DEVANAGARI_ZERO = 0x0966;

/** The digits in what was typed. Those of a Hindi keyboard count as digits too. */
export function digitsOf(typed: string): string {
  return typed
    .replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - DEVANAGARI_ZERO))
    .replace(/\D/g, '');
}

/** These parts as they are; each of the others holds `rest`. */
function only(parts: readonly DatePart[], fields: DateFields, rest: string): DateFields {
  const held = (part: DatePart): string => (parts.includes(part) ? fields[part] : rest);
  return { day: held('day'), month: held('month'), year: held('year') };
}

/** How many days the typed month has in the typed year. */
export function daysInMonth({ month, year }: DateFields): number {
  return new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
}

/**
 * The latest day it is anywhere on Earth. The birthplace is not known yet, and a baby born
 * this morning in India is not "in the future" for family in New Jersey.
 */
function latestToday(now: number): string {
  return new Date(now + FURTHEST_AHEAD_MS).toISOString().slice(0, 'YYYY-MM-DD'.length);
}

/**
 * The day in the fields. Someone who is asked only for a month or a year gives no day, and
 * then the first day of it is stored: 2018-06-01 for June 2018.
 */
export function readDateFields(
  typed: DateFields,
  asked: readonly DatePart[] = DATE_PARTS,
  now = Date.now(),
): DateReading {
  const refuse = (problem: DateProblem): DateReading => ({ isoDay: '', problem });
  const fields = only(asked, typed, '1');
  const { day, month, year } = fields;
  if (day === '' || month === '' || year === '') return refuse('missing');
  if (year.length !== YEAR_DIGITS) return refuse('year_digits');
  if (Number(year) < FIRST_YEAR) return refuse('too_early');
  if (Number(day) < 1 || Number(day) > daysInMonth(fields)) return refuse('no_such_day');
  const isoDay = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isoDay > latestToday(now) ? refuse('future') : { isoDay, problem: null };
}

/**
 * The fields that show a stored day, or empty ones when there is none. Parts that nobody gave
 * (the 1 in 2018-06-01 for June 2018) stay empty when `known` leaves them out.
 */
export function fieldsOf(isoDay: string, known: readonly DatePart[] = DATE_PARTS): DateFields {
  const [year = '', month = '', day = ''] = isoDay.split('-');
  const withoutZero = (digits: string): string => digits.replace(/^0/, '');
  return only(known, { day: withoutZero(day), month: withoutZero(month), year }, '');
}
