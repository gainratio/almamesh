/**
 * What three date fields (day, month, year) hold: a real day, or the one thing to fix.
 *
 * A day is text, YYYY-MM-DD, from here to the chart engine. There is no `Date` object in
 * between, so no time zone can move it to the day before or after.
 */

export const DATE_PARTS = ['day', 'month', 'year'] as const;
export type DatePart = (typeof DATE_PARTS)[number];

/** The fields as typed. The month is picked from a list, so it is '1' to '12' or empty. */
export type DateFields = Readonly<Record<DatePart, string>>;

export type DateProblem = 'day_digits' | 'missing' | 'year_digits' | 'too_early' | 'no_such_day' | 'future';

export type DateReading =
  | { readonly isoDay: string; readonly problem: null }
  | { readonly isoDay: ''; readonly problem: DateProblem };

/** The planet tables (DE421) begin in July 1899, so this is the first whole year a chart can have. */
export const FIRST_YEAR = 1900;

/** A day has one or two digits (none is not wrong yet, only missing), a year has four. */
const DAY = /^\d{0,2}$/;
const YEAR = /^\d{4}$/;

/** The clock furthest ahead on Earth, UTC+14. */
const FURTHEST_AHEAD_MS = 14 * 60 * 60 * 1000;

/** The first of the Unicode digits ०–९. */
const DEVANAGARI_ZERO = 0x0966;

/**
 * What a field keeps: what was typed, with the numerals of a Hindi keyboard as 0-9. Nothing
 * inside or after it is dropped, or "1/2" and "1 2" would turn into the 12th.
 */
export function withPlainDigits(typed: string): string {
  return typed.trimStart().replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - DEVANAGARI_ZERO));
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

export function readDateFields(fields: DateFields, now = Date.now()): DateReading {
  const refuse = (problem: DateProblem): DateReading => ({ isoDay: '', problem });
  const { month } = fields;
  const day = fields.day.trimEnd(); // a space after the number does no harm
  const year = fields.year.trimEnd();
  if (!DAY.test(day)) return refuse('day_digits');
  if (day === '' || month === '' || year === '') return refuse('missing');
  if (!YEAR.test(year)) return refuse('year_digits');
  if (Number(year) < FIRST_YEAR) return refuse('too_early');
  if (Number(day) < 1 || Number(day) > daysInMonth(fields)) return refuse('no_such_day');
  const isoDay = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isoDay > latestToday(now) ? refuse('future') : { isoDay, problem: null };
}

/** The fields that show a stored day, or empty ones when there is none. */
export function fieldsOf(isoDay: string): DateFields {
  const [year = '', month = '', day = ''] = isoDay.split('-');
  const withoutZero = (digits: string): string => digits.replace(/^0/, '');
  return { day: withoutZero(day), month: withoutZero(month), year };
}
