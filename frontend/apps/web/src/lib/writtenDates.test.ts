import { describe, expect, it } from 'vitest';
import type { Language } from '@almamesh/store';
import { localeForLanguage } from './dates';
import { findWrittenDates } from './writtenDates';

/** Every date in the text as [words, stored date, how exact it is]. */
function datesIn(text: string, language: Language = 'en'): (readonly [string, string, string])[] {
  return findWrittenDates(text, language).map((d) => [d.words, d.date, d.precision] as const);
}

describe('findWrittenDates', () => {
  it.each(['en', 'es', 'pt', 'hi'] as const)('reads all twelve months the way %s writes them', (language) => {
    for (const style of ['long', 'short'] as const) {
      const format = new Intl.DateTimeFormat(localeForLanguage(language), { month: style, year: 'numeric', timeZone: 'UTC' });
      for (let month = 1; month <= 12; month += 1) {
        const words = format.format(Date.UTC(2018, month - 1));
        expect(datesIn(words, language)).toEqual([[words, `2018-${String(month).padStart(2, '0')}-01`, 'month']]);
      }
    }
  });

  it.each([
    ['en', 'June 2018', '2018-06-01'],
    ['en', 'june, 2018', '2018-06-01'],
    ['en', 'Sept. 2018', '2018-09-01'],
    ['es', 'setiembre del 2018', '2018-09-01'],
    ['pt', 'MARCO de 2018', '2018-03-01'],
    ['hi', 'फरवरी 2018', '2018-02-01'],
    ['hi', 'अक्तूबर 2018', '2018-10-01'],
    ['en', 'junho de 2018', '2018-06-01'],
  ] as const)('app in %s: "%s" is that month, with no day claimed', (language, words, date) => {
    expect(datesIn(words, language)).toEqual([[words, date, 'month']]);
  });

  it.each([
    ['12 June 2018', 'en'],
    ['12th of June, 2018', 'en'],
    ['June 12, 2018', 'en'],
    ['Jun 12th 2018', 'en'],
    ['12-Jun-2018', 'en'],
    ['2018-06-12', 'en'],
    ['12 de junio de 2018', 'es'],
    ['12º de junho de 2018', 'pt'],
    ['12 जून 2018', 'hi'],
  ] as const)('"%s" is that very day', (words, language) => {
    expect(datesIn(words, language)).toEqual([[words, '2018-06-12', 'exact']]);
  });

  it.each(['12/06/2018', '12.06.2018', '12-06-2018'])('does not guess which month "%s" is', (digits) => {
    expect(datesIn(digits)).toEqual([[digits, '2018-01-01', 'year']]);
  });

  it.each([
    ['en', 'May or June 2018'],
    ['en', 'May/June 2018'],
    ['en', 'Mar. - Jun. 2018'],
    ['en', 'March to 5 June 2018'],
    ['es', 'mayo y junio de 2018'],
    ['pt', 'maio ou junho de 2018'],
    ['hi', 'मई या जून 2018'],
  ] as const)('app in %s: does not guess which of the two months "%s" is', (language, words) => {
    expect(datesIn(words, language)).toEqual([[words, '2018-01-01', 'year']]);
  });

  it('does not claim a day that is not in the calendar', () => {
    expect(datesIn('31 June 2018')).toEqual([['31 June 2018', '2018-06-01', 'month']]);
    expect(datesIn('2018-02-30')).toEqual([['2018-02-30', '2018-02-01', 'month']]);
  });

  it('does not take ordinary words for months', () => {
    // "out" is short for October in Portuguese, and nothing of the kind in English.
    expect(datesIn('I moved out 2018')).toEqual([['2018', '2018-01-01', 'year']]);
    expect(datesIn('Mudei out 2018', 'pt')).toEqual([['out 2018', '2018-10-01', 'month']]);
    expect(datesIn('a walkmar 2018')).toEqual([['2018', '2018-01-01', 'year']]);
    // "mar" is short for March in Spanish, and also the sea.
    expect(datesIn('frente al mar en junio de 2018', 'es')).toEqual([['junio de 2018', '2018-06-01', 'month']]);
  });

  it('does not take an age for the day of the month', () => {
    expect(datesIn('married at 30, June 2018')).toEqual([['June 2018', '2018-06-01', 'month']]);
  });

  it('says where each date is, and finds none without a year', () => {
    const text = 'Wedding in June 2018, new job in 2020';
    expect(findWrittenDates(text, 'en').map(({ index, words }) => text.slice(index, index + words.length))).toEqual(['June 2018', '2020']);
    expect(datesIn('some time in June')).toEqual([]);
  });
});
