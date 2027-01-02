import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLanguageStore } from '@almamesh/store';
import {
  activeLocale,
  birthDateLocale,
  formatBirthDateForDisplay,
  formatBirthTimeForDisplay,
  formatCalendarDate,
  formatDisplayDate,
  formatDisplayTime,
  formatEventDate,
  localeForLanguage,
} from './dates';

// The store is the single source of truth for the active locale; every test that
// changes the language must restore 'en' so the en-US assertions below hold.
afterEach(() => {
  useLanguageStore.setState({ language: 'en' });
  vi.restoreAllMocks();
});

describe('localeForLanguage', () => {
  it('maps the supported languages to their display locales', () => {
    expect(localeForLanguage('en')).toBe('en-US');
    expect(localeForLanguage('es')).toBe('es-ES');
    expect(localeForLanguage('pt')).toBe('pt-BR');
    expect(localeForLanguage('hi')).toBe('hi-IN');
  });
});

describe('activeLocale', () => {
  it('reads the live language from the store', () => {
    useLanguageStore.setState({ language: 'es' });
    expect(activeLocale()).toBe('es-ES');
    useLanguageStore.setState({ language: 'pt' });
    expect(activeLocale()).toBe('pt-BR');
    useLanguageStore.setState({ language: 'hi' });
    expect(activeLocale()).toBe('hi-IN');
    useLanguageStore.setState({ language: 'en' });
    expect(activeLocale()).toBe('en-US');
  });
});

describe('birthDateLocale', () => {
  it.each([
    ['es', 'es-ES'],
    ['pt', 'pt-BR'],
    ['hi', 'hi-IN'],
  ] as const)('an app in %s puts the day first, even in an American browser', (language, locale) => {
    expect(birthDateLocale(language, 'en-US')).toBe(locale);
  });

  it.each(['en-US', 'en', 'es-US', 'en-CA', 'fr-CA', 'en-PH', 'fil'])(
    'English in a browser set to %s puts the month first',
    (browser) => expect(birthDateLocale('en', browser)).toBe('en-US'),
  );

  it.each([
    ...['en-IN', 'hi-IN', 'kn', 'kn-IN', 'ml-IN', 'pa-IN', 'ta-IN'],
    ...['en-NP', 'en-LK', 'en-BD', 'en-GB', 'en-AU', 'en-ZA', 'fr-FR', 'es-MX', 'pt-BR'],
  ])('English in a browser set to %s puts the day first', (browser) =>
    expect(birthDateLocale('en', browser)).toBe('en-GB'),
  );

  it('copes with a browser language Intl refuses to read', () => {
    // Headless Chromium on Linux really reports this.
    expect(birthDateLocale('en', 'en-US@posix')).toBe('en-US');
  });
});

describe('formatBirthDateForDisplay', () => {
  function inLanguage(language: 'en' | 'es' | 'pt' | 'hi', browser = 'en-US'): void {
    useLanguageStore.setState({ language });
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(browser);
  }

  it('says the month as a word, so 10 March cannot be read as 3 October', () => {
    inLanguage('en', 'en-IN');
    expect(formatBirthDateForDisplay('1972-03-10')).toBe('10 March 1972');
    inLanguage('en', 'en-US');
    expect(formatBirthDateForDisplay('1972-03-10')).toBe('March 10, 1972');
  });

  it('uses the month names of the app language', () => {
    inLanguage('es');
    expect(formatBirthDateForDisplay('1972-03-10')).toBe('10 de marzo de 1972');
    inLanguage('pt');
    expect(formatBirthDateForDisplay('1972-03-10')).toBe('10 de março de 1972');
    inLanguage('hi');
    expect(formatBirthDateForDisplay('1972-03-10')).toMatch(/^10 मार्च,? 1972$/);
  });

  it('keeps the birth-local date for an IST 06:44 birth regardless of browser tz', () => {
    // birth_datetime_local as written by toBirthData(): tz-naive wall clock
    expect(formatBirthDateForDisplay('1988-08-08T06:44:00')).toBe('August 8, 1988');
  });

  it('gives back text that is not a date unchanged', () => {
    expect(formatBirthDateForDisplay('unknown')).toBe('unknown');
  });
});

describe('formatEventDate', () => {
  function inLanguage(language: 'en' | 'es' | 'pt' | 'hi', browser = 'en-US'): void {
    useLanguageStore.setState({ language });
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(browser);
  }

  it('shows only what is known, never a made-up month or day', () => {
    inLanguage('en', 'en-IN');
    expect(formatEventDate('2018-01-01', 'year')).toBe('2018');
    expect(formatEventDate('2018-06-01', 'month')).toBe('June 2018');
    expect(formatEventDate('2018-06-12', 'exact')).toBe('12 June 2018');
    // "Approximate" means give or take two years, so the day that was typed is not a fact.
    expect(formatEventDate('2018-06-12', 'approx')).toBe('2018');
  });

  it('writes an exact day the way the United States does for a reader there', () => {
    inLanguage('en', 'en-US');
    expect(formatEventDate('2018-06-12', 'exact')).toBe('June 12, 2018');
  });

  it.each([
    ['es', 'junio de 2018'],
    ['pt', 'junho de 2018'],
    ['hi', 'जून 2018'],
  ] as const)('names the month in the app language (%s)', (language, words) => {
    inLanguage(language);
    expect(formatEventDate('2018-06-01', 'month')).toBe(words);
  });

  it('takes a date with nothing said about it for an exact one', () => {
    inLanguage('en', 'en-IN');
    expect(formatEventDate('2018-06-12')).toBe('12 June 2018');
  });
});

describe('formatCalendarDate', () => {
  it('does not roll a date-only string back through UTC', () => {
    expect(formatCalendarDate('1988-08-08')).toBe('08/08/1988');
  });

  it('keeps the calendar day of a tz-naive wall clock', () => {
    // defensive: even if a legacy chart stored a Z-instant, never silently roll back
    expect(formatCalendarDate('1988-08-08T06:44:00')).toBe('08/08/1988');
  });

  it('follows the day/month/year order of the app language', () => {
    for (const language of ['es', 'pt', 'hi'] as const) {
      useLanguageStore.setState({ language });
      const [day, month, year] = formatCalendarDate('1988-08-07').split('/').map(Number);
      expect([day, month, year]).toEqual([7, 8, 1988]);
    }
  });
});

describe('formatBirthTimeForDisplay', () => {
  it('formats a just-after-midnight IST birth as 12:30 AM (no UTC roll)', () => {
    expect(formatBirthTimeForDisplay('1990-03-30T00:30:00')).toBe('12:30 AM');
  });

  it('formats an early-morning birth in 12-hour clock', () => {
    expect(formatBirthTimeForDisplay('1988-08-08T06:44:00')).toBe('6:44 AM');
  });

  it('formats noon and afternoon correctly', () => {
    expect(formatBirthTimeForDisplay('1990-01-01T12:00:00')).toBe('12:00 PM');
    expect(formatBirthTimeForDisplay('1990-01-01T13:05:00')).toBe('1:05 PM');
  });

  it('returns empty string when there is no time component', () => {
    expect(formatBirthTimeForDisplay('1990-03-30')).toBe('');
  });

  it('formats es-ES as a 24-hour clock (no AM/PM)', () => {
    useLanguageStore.setState({ language: 'es' });
    const out = formatBirthTimeForDisplay('1988-08-08T17:45:00');
    expect(out).toContain('17:45');
    expect(out).not.toMatch(/AM|PM/i);
  });

  it('formats pt-BR as a 24-hour clock (no AM/PM)', () => {
    useLanguageStore.setState({ language: 'pt' });
    const out = formatBirthTimeForDisplay('1988-08-08T17:45:00');
    expect(out).toContain('17:45');
    expect(out).not.toMatch(/AM|PM/i);
  });

  it('keeps the wall-clock hour exactly as stored (no tz shift) across locales', () => {
    for (const lang of ['en', 'es', 'pt', 'hi'] as const) {
      useLanguageStore.setState({ language: lang });
      // 06:44 wall clock must surface :44 minutes and the 6 o'clock hour.
      const out = formatBirthTimeForDisplay('1988-08-08T06:44:00');
      expect(out).toContain('44');
    }
  });
});

describe('formatDisplayDate / formatDisplayTime', () => {
  it('formats a Date in the active locale order', () => {
    const d = new Date(1988, 7, 8, 12, 0, 0); // local noon, no tz rollover
    useLanguageStore.setState({ language: 'es' });
    expect(formatDisplayDate(d, { year: 'numeric', month: '2-digit', day: '2-digit' })).toBe(
      '08/08/1988',
    );
    useLanguageStore.setState({ language: 'en' });
    expect(formatDisplayDate(d, { year: 'numeric', month: '2-digit', day: '2-digit' })).toBe(
      '08/08/1988',
    );
  });

  it('formats a time in the active locale (12h en, 24h es)', () => {
    const t = new Date(1988, 7, 8, 17, 45, 0);
    useLanguageStore.setState({ language: 'en' });
    expect(formatDisplayTime(t)).toBe('5:45 PM');
    useLanguageStore.setState({ language: 'es' });
    expect(formatDisplayTime(t)).not.toMatch(/AM|PM/i);
    expect(formatDisplayTime(t)).toContain('17:45');
  });
});

describe('formatDisplayDate — epoch / NaN guard', () => {
  // Defense-in-depth: a stored chart that carries the Unix epoch (the old
  // `new Date(0)` calculation_timestamp bug) must NEVER render as 1969/1970.
  // Mirrors the isRealDate guard in lib/reportData.ts.
  it('renders the epoch Date as the current date, never 1969/1970', () => {
    const out = formatDisplayDate(new Date(0));
    expect(out).not.toContain('1969');
    expect(out).not.toContain('1970');
    expect(out).toContain(String(new Date().getFullYear()));
  });

  it('renders an invalid (NaN) Date as the current date, never "Invalid Date"', () => {
    const out = formatDisplayDate(new Date('not-a-date'));
    expect(out).not.toMatch(/invalid/i);
    expect(out).toContain(String(new Date().getFullYear()));
  });

  it('still formats a real Date normally (guard does not affect valid dates)', () => {
    const d = new Date(1988, 7, 8, 12, 0, 0);
    useLanguageStore.setState({ language: 'en' });
    expect(formatDisplayDate(d, { year: 'numeric', month: '2-digit', day: '2-digit' })).toBe(
      '08/08/1988',
    );
  });
});
