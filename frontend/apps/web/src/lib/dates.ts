/**
 * How dates and times are shown.
 *
 * Everything here follows the user's chosen UI language, read from `@almamesh/store`'s
 * language store (en→en-US, es→es-ES, pt→pt-BR, hi→hi-IN). The BIRTH DATE and the dates of
 * LIFE EVENTS also follow the country for English readers, see `birthDateLocale`.
 */

import type { EventDatePrecision } from '@almamesh/shared-types';
import { type Language, useLanguageStore } from '@almamesh/store';

/** The BCP-47 display locale for each supported UI language. */
const LOCALE_BY_LANGUAGE: Record<Language, string> = {
  en: 'en-US',
  es: 'es-ES',
  pt: 'pt-BR',
  hi: 'hi-IN',
};

/** Map a supported UI language to its display locale (en→en-US, es→es-ES, pt→pt-BR, hi→hi-IN). */
export function localeForLanguage(lang: Language): string {
  return LOCALE_BY_LANGUAGE[lang];
}

/**
 * The active display locale, read from the language store's current value. Used
 * by the non-React display formatters below (no hooks — safe to call anywhere).
 */
export function activeLocale(): string {
  return localeForLanguage(useLanguageStore.getState().language);
}

/** The month as a word, so 10 March can never be read as 3 October. */
const DATE_IN_WORDS: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

/** The regions that write the month first. Every other one puts the day first. */
const MONTH_FIRST_REGIONS: ReadonlySet<string | undefined> = new Set(['US', 'CA', 'PH']);

/**
 * The locale a birth date is typed and shown in. Spanish, Portuguese and Hindi put the
 * day first. English depends on the region of the browser's own language, not on how that
 * language writes a long date: Malayalam puts the year first there, and India still reads
 * 5/11 as 5 November.
 */
export function birthDateLocale(language: Language, browserLanguage: string): string {
  if (language !== 'en') return localeForLanguage(language);
  // Headless Chromium on Linux reports "en-US@posix", and Intl throws on the suffix.
  const [tag] = browserLanguage.split('@');
  return MONTH_FIRST_REGIONS.has(new Intl.Locale(tag).maximize().region) ? 'en-US' : 'en-GB';
}

/**
 * True when a value parses to a real, finite calendar instant. The epoch
 * (value 0 / "1970-…") is treated as "no date": a stored chart carrying the old
 * `new Date(0)` calculation_timestamp must never render as December 31, 1969.
 * Mirrors the guard in `lib/reportData.ts`.
 */
function isRealDate(date: Date): boolean {
  return !Number.isNaN(date.getTime()) && date.getTime() !== 0;
}

/** Explicit IANA timezone of the viewer, falling back to `'UTC'` when unnamed. */
export function resolvedViewerTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

/**
 * Format a real `Date` in the active UI locale. Generic call-site helper for any
 * machine instant (e.g. a dasha start/end ISO date or `generated_at`).
 *
 * Always normalizes through an explicit `timeZone` (`opts.timeZone` when given,
 * otherwise the viewer's resolved IANA zone) so timestamps never render under
 * an implicit or ambiguous host-default zone.
 *
 * Defense-in-depth: an epoch / NaN `Date` falls back to the current date so the
 * UI never shows "1969"/"1970" or "Invalid Date" — it is the last line guarding
 * against a stored chart that carried the Unix-epoch calculation_timestamp.
 */
export function formatDisplayDate(date: Date, opts?: Intl.DateTimeFormatOptions): string {
  const base: Intl.DateTimeFormatOptions = opts ?? {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  };
  const options: Intl.DateTimeFormatOptions = base.timeZone
    ? base
    : { ...base, timeZone: resolvedViewerTimeZone() };
  const safe = isRealDate(date) ? date : new Date();
  return new Intl.DateTimeFormat(activeLocale(), options).format(safe);
}

/**
 * Format the time-of-day of a real `Date` in the active UI locale. The 12h/24h
 * convention follows the locale (en→12h with AM/PM, es/pt→24h).
 */
export function formatDisplayTime(date: Date, opts?: Intl.DateTimeFormatOptions): string {
  const base: Intl.DateTimeFormatOptions = opts ?? {
    hour: 'numeric',
    minute: '2-digit',
  };
  const options: Intl.DateTimeFormatOptions = base.timeZone
    ? base
    : { ...base, timeZone: resolvedViewerTimeZone() };
  const safe = isRealDate(date) ? date : new Date();
  return new Intl.DateTimeFormat(activeLocale(), options).format(safe);
}

/**
 * Format the calendar day of a stored tz-naive datetime ("YYYY-MM-DDTHH:mm:ss" or
 * "YYYY-MM-DD"). Text that is not a date comes back unchanged.
 *
 * tz-naive guarantee: the stored value is a birth-local WALL CLOCK, never an
 * instant. We parse the integer Y/M/D parts, build the `Date` at noon UTC and
 * format it in UTC, so the viewer's own timezone never moves the day.
 */
function formatStoredDay(local: string, locale: string, options: Intl.DateTimeFormatOptions): string {
  const datePart = local.split('T')[0] ?? '';
  const [year, month, day] = datePart.split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day) || !year || !month || !day) {
    return local;
  }
  const safe = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (Number.isNaN(safe.getTime())) {
    return local;
  }
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(safe);
}

/** A stored birth date in words: "10 March 1972", or "March 10, 1972" in the United States. */
export function formatBirthDateForDisplay(local: string): string {
  const { language } = useLanguageStore.getState();
  return formatStoredDay(local, birthDateLocale(language, navigator.language), DATE_IN_WORDS);
}

/** What a life event's date really says, by how exactly the person knows it. */
const KNOWN_PARTS: Readonly<Record<EventDatePrecision, Intl.DateTimeFormatOptions>> = {
  exact: DATE_IN_WORDS,
  month: { month: 'long', year: 'numeric' },
  year: { year: 'numeric' },
  // Give or take two years: the day that was typed is not a fact.
  approx: { year: 'numeric' },
};

/** A life event's date in words: "12 June 2018", "June 2018" or "2018", never a made-up day. */
export function formatEventDate(date: string, precision: EventDatePrecision = 'exact'): string {
  const { language } = useLanguageStore.getState();
  return formatStoredDay(date, birthDateLocale(language, navigator.language), KNOWN_PARTS[precision]);
}

/** Any other stored day in digits, in the UI language's order (en→MM/DD/YYYY, es/pt/hi→DD/MM/YYYY). */
export function formatCalendarDate(local: string): string {
  return formatStoredDay(local, activeLocale(), { year: 'numeric', month: '2-digit', day: '2-digit' });
}

/**
 * Format the time component of a stored tz-naive birth-local datetime
 * ("YYYY-MM-DDTHH:mm:ss") in the active UI locale (en→12-hour "h:mm AM/PM",
 * es/pt→24-hour). Returns "" when there is no time component (date-only string).
 *
 * tz-naive guarantee: the hour/minute come straight from the stored wall clock;
 * we build the `Date` from those parsed integers (at an arbitrary fixed date) so
 * it is never reparsed via UTC, then let Intl pick the locale's clock convention.
 */
export function formatBirthTimeForDisplay(local: string): string {
  const timePart = local.split('T')[1];
  if (!timePart) return '';
  const [hourStr, minuteStr] = timePart.split(':');
  const hour24 = Number(hourStr);
  const minute = Number(minuteStr);
  const safe = new Date(2000, 0, 1, hour24, minute, 0);
  return new Intl.DateTimeFormat(activeLocale(), {
    hour: 'numeric',
    minute: '2-digit',
  }).format(safe);
}
