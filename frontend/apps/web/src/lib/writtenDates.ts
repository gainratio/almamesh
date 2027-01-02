/**
 * Dates the way people write them in a sentence: "June 2018", "12 June 2018",
 * "June 12, 2018", "junio de 2018", "जून 2018", "2018-06-12", or only "2018".
 * Nothing is guessed. 12/06/2018 is June in one country and December in
 * another, and "May or June 2018" leaves two months open, so only the year is read.
 */
import type { EventDatePrecision } from '@almamesh/shared-types';
import { SUPPORTED_LANGUAGES, type Language } from '@almamesh/store';
import { localeForLanguage } from './dates';

export interface WrittenDate {
  /** Where the words start in the text. */
  readonly index: number;
  readonly words: string;
  /** YYYY-MM-DD, with 01 for a month or a day that was not said. */
  readonly date: string;
  readonly precision: EventDatePrecision;
}

type MonthName = readonly [name: string, month: number];

/** Spellings people use that the platform's own month names leave out. */
const OTHER_SPELLINGS: readonly MonthName[] = [
  ['sept', 9],
  ['setiembre', 9],
  ['marco', 3],
  ['फरवरी', 2],
  ['सितम्बर', 9],
  ['अक्तूबर', 10],
  ['नवम्बर', 11],
  ['दिसम्बर', 12],
];

/** A locale's month names, without the mark that ends a short one ("jan.", "जन॰"). */
function monthNames(locale: string, month: 'long' | 'short'): readonly MonthName[] {
  const format = new Intl.DateTimeFormat(locale, { month, timeZone: 'UTC' });
  return Array.from({ length: 12 }, (_, i): MonthName => {
    const name = format.format(Date.UTC(2000, i)).toLowerCase().normalize('NFC');
    return [name.replace(/[.॰]$/, ''), i + 1];
  });
}

/**
 * Full names count in all four languages, whatever the app is set to. Short ones
 * count in English and the app's own language only: "out" is October in
 * Portuguese and an ordinary word in English.
 */
function monthsByName(language: Language): ReadonlyMap<string, number> {
  return new Map([
    ...SUPPORTED_LANGUAGES.flatMap((each) => monthNames(localeForLanguage(each), 'long')),
    ...monthNames(localeForLanguage('en'), 'short'),
    ...monthNames(localeForLanguage(language), 'short'),
    ...OTHER_SPELLINGS,
  ]);
}

const SPACE = String.raw`[^\S\n]`;
const OF = `(?:(?:of|del?)${SPACE}+)?`;
const DAY = String.raw`(\d{1,2})(?:st|nd|rd|th|º|°)?`;
/** No comma here: in "married at 30, June 2018" the 30 is an age. */
const DAY_TO_MONTH = `(?:${SPACE}|[/-])+${OF}`;
const AFTER_MONTH = `(?:${SPACE}|[.॰,/-])+${OF}`;
/** What joins two months: "May or June", "mayo y junio", "मई-जून". */
const OR_ANOTHER_MONTH = String.raw`[.॰]?(?:${SPACE}*[/–-]${SPACE}*|${SPACE}+(?:or|and|to|o|y|a|ou|e|या|और|से)${SPACE}+)`;
/** A day and a month in digits, in either order: "12/06/". */
const IN_DIGITS = String.raw`(?:(?<!\d)\d{1,2}[./-]\d{1,2}[./-])?`;
const YEAR = String.raw`(?<!\d)((?:19|20)\d{2})(?:-(0[1-9]|1[0-2])-(\d{2}))?(?!\d)`;

/** A year, with the month and the day when they are written next to it. */
function datePattern(names: readonly string[]): RegExp {
  const month = String.raw`(?<![\p{L}\p{M}])(${names.join('|')})`;
  const dayBefore = String.raw`(?:(?<!\d)${DAY}${DAY_TO_MONTH})?`;
  const dayAfter = `(?:${DAY}${AFTER_MONTH})?`;
  const inWords = `(?:${month}${OR_ANOTHER_MONTH})?${dayBefore}${month}${AFTER_MONTH}${dayAfter}`;
  return new RegExp(`(?:${inWords}|${IN_DIGITS})${YEAR}`, 'giu');
}

const twoDigits = (n: number): string => String(n).padStart(2, '0');

/** What is stored for a date, and how exact that is. Month 0 means it is not known. A day the month does not have is not claimed. */
function storedAs(year: string, month: number, day: number): Pick<WrittenDate, 'date' | 'precision'> {
  if (!month) return { date: `${year}-01-01`, precision: 'year' };
  const lastDay = new Date(Date.UTC(Number(year), month, 0)).getUTCDate();
  const isRealDay = day >= 1 && day <= lastDay;
  return {
    date: `${year}-${twoDigits(month)}-${twoDigits(isRealDay ? day : 1)}`,
    precision: isRealDay ? 'exact' : 'month',
  };
}

/** Every date in the text, in order. The text must be in Unicode NFC. */
export function findWrittenDates(text: string, language: Language): readonly WrittenDate[] {
  const months = monthsByName(language);
  return [...text.matchAll(datePattern([...months.keys()]))].map((match) => {
    const [words, otherMonth, dayBefore, name, dayAfter, year, isoMonth, isoDay] = match;
    const month = otherMonth ? 0 : (months.get(name?.toLowerCase()) ?? Number(isoMonth ?? 0));
    return { index: match.index, words, ...storedAs(year, month, Number(dayBefore ?? dayAfter ?? isoDay)) };
  });
}
