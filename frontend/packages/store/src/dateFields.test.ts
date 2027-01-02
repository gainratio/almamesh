import { describe, expect, it } from 'vitest';

import { type DateFields, daysInMonth, fieldsOf, readDateFields, withPlainDigits } from './dateFields';

/** New Year's Day 2027, 15:00 in New Jersey: already 2 January in India. */
const NOW = Date.parse('2027-01-01T20:00:00Z');

const typed = (day: string, month: string, year: string): DateFields => ({ day, month, year });
const dayOf = (fields: DateFields): string => readDateFields(fields, NOW).isoDay;
const problemOf = (fields: DateFields): string | null => readDateFields(fields, NOW).problem;

describe('three date fields', () => {
  it('make one day, with or without leading zeros', () => {
    expect(dayOf(typed('5', '1', '1990'))).toBe('1990-01-05');
    expect(dayOf(typed('05', '1', '1990'))).toBe('1990-01-05');
    expect(dayOf(typed('5', '11', '1990'))).toBe('1990-11-05');
    expect(problemOf(typed('5', '11', '1990'))).toBeNull();
  });

  it('are no date until all three are filled in', () => {
    for (const fields of [typed('', '11', '1990'), typed('5', '', '1990'), typed('5', '11', ''), typed('', '', '')]) {
      expect(readDateFields(fields, NOW)).toEqual({ isoDay: '', problem: 'missing' });
    }
  });

  it('refuse anything in the day box that is not one or two digits, at once', () => {
    for (const text of ['1/2', '1 2', '1980-03-04', '4 March 1980', '19800304', '005', '5/', '-5', '5e0']) {
      for (const fields of [typed(text, '', ''), typed(text, '3', '1980')]) {
        expect(readDateFields(fields, NOW)).toEqual({ isoDay: '', problem: 'day_digits' });
      }
    }
  });

  it('do not mind a space after the number', () => {
    expect(dayOf(typed('5 ', '11', '1990 '))).toBe('1990-11-05');
  });

  it('are no date until the year has exactly four digits', () => {
    for (const year of ['1', '90', '199', '19900', '19 0', '1e3', '-199', '1990-03-04']) {
      expect(readDateFields(typed('5', '11', year), NOW)).toEqual({ isoDay: '', problem: 'year_digits' });
    }
  });

  it('refuse a day that month does not have, and know how many it has', () => {
    const impossible: readonly [DateFields, number][] = [
      [typed('31', '4', '1990'), 30],
      [typed('31', '11', '1990'), 30],
      [typed('29', '2', '1990'), 28],
      [typed('30', '2', '2024'), 29],
      [typed('32', '1', '1990'), 31],
      [typed('0', '1', '1990'), 31],
    ];
    for (const [fields, days] of impossible) {
      expect(readDateFields(fields, NOW)).toEqual({ isoDay: '', problem: 'no_such_day' });
      expect(daysInMonth(fields)).toBe(days);
    }
    expect(dayOf(typed('29', '2', '2024'))).toBe('2024-02-29');
  });

  it('start at the year 1900, where the planet tables start', () => {
    expect(problemOf(typed('31', '12', '1899'))).toBe('too_early');
    expect(problemOf(typed('5', '11', '0090'))).toBe('too_early');
    expect(dayOf(typed('1', '1', '1900'))).toBe('1900-01-01');
  });

  it('take today anywhere on Earth, and nothing after it', () => {
    expect(dayOf(typed('1', '1', '2027'))).toBe('2027-01-01');
    // Born this morning in India, typed the same moment in New Jersey.
    expect(dayOf(typed('2', '1', '2027'))).toBe('2027-01-02');
    expect(readDateFields(typed('3', '1', '2027'), NOW)).toEqual({ isoDay: '', problem: 'future' });
  });
});

describe('the fields for a stored day', () => {
  it('show it without leading zeros, and come back as the same day', () => {
    expect(fieldsOf('1990-01-05')).toEqual(typed('5', '1', '1990'));
    for (const day of ['1972-03-10', '1990-11-05', '2000-10-10', '2024-02-29']) expect(dayOf(fieldsOf(day))).toBe(day);
  });

  it('are empty when there is no day', () => {
    expect(fieldsOf('')).toEqual(typed('', '', ''));
  });
});

describe('what is typed into a field', () => {
  it('stays as typed: 1/2 and 1 2 must not become 12', () => {
    for (const text of ['05', '5/', '1/2', '1 2', '1 ', '1980-03-04', '4 March 1980']) {
      expect(withPlainDigits(text)).toBe(text);
    }
  });

  it('leaves a field with nothing but a space empty', () => {
    expect(withPlainDigits(' ')).toBe('');
    expect(withPlainDigits(' 5')).toBe('5');
  });

  it('may be in the numerals of a Hindi keyboard', () => {
    expect(withPlainDigits('१९९०')).toBe('1990');
  });
});
