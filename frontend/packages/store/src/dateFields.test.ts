import { describe, expect, it } from 'vitest';

import { DATE_PARTS, type DateFields, type DatePart, daysInMonth, digitsOf, fieldsOf, readDateFields } from './dateFields';

/** New Year's Day 2027, 15:00 in New Jersey: already 2 January in India. */
const NOW = Date.parse('2027-01-01T20:00:00Z');

const typed = (day: string, month: string, year: string): DateFields => ({ day, month, year });
const read = (fields: DateFields, asked: readonly DatePart[] = DATE_PARTS) => readDateFields(fields, asked, NOW);
const dayOf = (fields: DateFields): string => read(fields).isoDay;
const problemOf = (fields: DateFields): string | null => read(fields).problem;

describe('three date fields', () => {
  it('make one day, with or without leading zeros', () => {
    expect(dayOf(typed('5', '1', '1990'))).toBe('1990-01-05');
    expect(dayOf(typed('05', '1', '1990'))).toBe('1990-01-05');
    expect(dayOf(typed('5', '11', '1990'))).toBe('1990-11-05');
    expect(problemOf(typed('5', '11', '1990'))).toBeNull();
  });

  it('are no date until all three are filled in', () => {
    for (const fields of [typed('', '11', '1990'), typed('5', '', '1990'), typed('5', '11', ''), typed('', '', '')]) {
      expect(read(fields)).toEqual({ isoDay: '', problem: 'missing' });
    }
  });

  it('are no date while the year has fewer than four digits', () => {
    for (const year of ['1', '90', '199']) {
      expect(read(typed('5', '11', year))).toEqual({ isoDay: '', problem: 'year_digits' });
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
      expect(read(fields)).toEqual({ isoDay: '', problem: 'no_such_day' });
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
    expect(read(typed('3', '1', '2027'))).toEqual({ isoDay: '', problem: 'future' });
  });
});

describe('when only a part of the date is asked for', () => {
  it('that part stands for the first day of it', () => {
    expect(read(typed('', '6', '2018'), ['month', 'year']).isoDay).toBe('2018-06-01');
    expect(read(typed('', '', '2018'), ['year']).isoDay).toBe('2018-01-01');
  });

  it('the rest is not looked at', () => {
    expect(read(typed('31', '6', '2018'), ['month', 'year']).isoDay).toBe('2018-06-01');
  });

  it('the part itself still has to be there', () => {
    expect(read(typed('12', '', '2018'), ['month', 'year'])).toEqual({ isoDay: '', problem: 'missing' });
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

  it('leave out the parts that nobody gave', () => {
    expect(fieldsOf('2018-06-01', ['month', 'year'])).toEqual(typed('', '6', '2018'));
  });
});

describe('what is typed into a number field', () => {
  it('keeps the digits only', () => {
    expect(digitsOf('5/')).toBe('5');
    expect(digitsOf('05')).toBe('05');
    expect(digitsOf('Nov')).toBe('');
  });

  it('reads the numerals a Hindi keyboard types', () => {
    expect(digitsOf('१९९०')).toBe('1990');
  });
});
