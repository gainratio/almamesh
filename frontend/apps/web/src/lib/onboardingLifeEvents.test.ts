import { describe, expect, it } from 'vitest';
import type { ProviderConfig } from '@almamesh/llm';
import type { Language } from '@almamesh/store';

import {
  describeLifeEvent,
  deterministicallyStructureNarrative,
  prepareOnboardingLifeEvents,
} from './onboardingLifeEvents';

/** What was understood, one line per event: "marriage | 2018-06-01 month | I got married in June 2018". */
function understood(text: string, language: Language = 'en'): string[] {
  return deterministicallyStructureNarrative(text, language).map(
    (event) => `${event.category} | ${event.date} ${event.precision} | ${event.description}`,
  );
}

describe('deterministicallyStructureNarrative', () => {
  it('separates Spanish dated events without network access', () => {
    const events = deterministicallyStructureNarrative(
      'Me casé en 2015. Cambié de carrera en 2020.',
      'es',
    );

    expect(events.map((event) => event.category)).toEqual(['marriage', 'career_change']);
  });

  it('separates Portuguese dated events without network access', () => {
    const events = deterministicallyStructureNarrative(
      'Casei em 2015; mudei de carreira em 2020.',
      'pt',
    );

    expect(events.map((event) => event.category)).toEqual(['marriage', 'career_change']);
  });

  it('extracts each dated milestone from a compound narrative sentence', () => {
    const events = deterministicallyStructureNarrative(
      'I got married in June 2015. Then we relocated to Pune in 2019 for work, my first child was born in 2021, and I changed careers in 2023 after finishing a certification.',
      'en',
    );

    expect(events.map((event) => [event.date, event.precision, event.category])).toEqual([
      ['2015-06-01', 'month', 'marriage'],
      ['2019-01-01', 'year', 'relocation'],
      ['2021-01-01', 'year', 'childbirth'],
      ['2023-01-01', 'year', 'career_change'],
    ]);
  });

  it('keeps the month that was written, and leaves no stray comma behind', () => {
    expect(understood('I got married in June 2018, started a new job in March 2020.')).toEqual([
      'marriage | 2018-06-01 month | I got married in June 2018',
      'career_change | 2020-03-01 month | started a new job in March 2020',
    ]);
  });

  it.each([
    ['es', 'Me casé en junio de 2018 y cambié de trabajo el 12 de marzo de 2020.', 'Me casé en junio de 2018', 'cambié de trabajo el 12 de marzo de 2020'],
    ['pt', 'Casei em junho de 2018 e mudei de emprego em 12 de março de 2020.', 'Casei em junho de 2018', 'mudei de emprego em 12 de março de 2020'],
    ['hi', 'जून 2018 में मेरी शादी हुई, और 12 मार्च 2020 को नई नौकरी शुरू की।', 'जून 2018 में मेरी शादी हुई', '12 मार्च 2020 को नई नौकरी शुरू की'],
  ] as const)('reads months and days in %s', (language, text, wedding, job) => {
    expect(understood(text, language)).toEqual([
      `marriage | 2018-06-01 month | ${wedding}`,
      `career_change | 2020-03-12 exact | ${job}`,
    ]);
  });

  it('gives each date its own event when the date comes first', () => {
    const expected = [
      'marriage | 2018-06-01 month | In June 2018 I got married',
      'career_change | 2020-03-01 month | in March 2020 I started a new job',
    ];
    expect(understood('In June 2018 I got married, in March 2020 I started a new job.')).toEqual(expected);
  });

  it('follows a comma between the date and what happened', () => {
    expect(understood('In June 2018, I got married. In March 2020, I started a new job.')).toEqual([
      'marriage | 2018-06-01 month | In June 2018, I got married',
      'career_change | 2020-03-01 month | In March 2020, I started a new job',
    ]);
    expect(understood('I got married, June 2018')).toEqual(['marriage | 2018-06-01 month | I got married, June 2018']);
    expect(understood('In June 2018, I got married, in March 2020, I started a new job')).toEqual([
      'marriage | 2018-06-01 month | In June 2018, I got married',
      'career_change | 2020-03-01 month | in March 2020, I started a new job',
    ]);
  });

  it('never gives one event the date of another', () => {
    // The first example on the setup page. It used to record a career change in 2018, the year of the child.
    expect(
      understood('I got married in June 2015, had my first child in 2018, and changed careers from engineering to teaching in 2020.'),
    ).toEqual([
      'marriage | 2015-06-01 month | I got married in June 2015',
      'career_change | 2020-01-01 year | changed careers from engineering to teaching in 2020',
    ]);
    expect(understood('I got my degree and in 2018 I got married.')).toEqual([
      'marriage | 2018-01-01 year | in 2018 I got married',
    ]);
  });

  it('reads a bare list, with the years before or after the events', () => {
    expect(understood('2015 married 2018 divorced 2020 new job')).toEqual([
      'marriage | 2015-01-01 year | 2015 married',
      'breakup | 2018-01-01 year | 2018 divorced',
      'career_change | 2020-01-01 year | 2020 new job',
    ]);
    expect(understood('married 2015 divorced 2018 new job 2020')).toEqual([
      'marriage | 2015-01-01 year | married 2015',
      'breakup | 2018-01-01 year | divorced 2018',
      'career_change | 2020-01-01 year | new job 2020',
    ]);
  });

  it('leaves no stray bullets or brackets behind', () => {
    expect(understood('- Married (June 2018)\n- New job (March 2020, in Pune)')).toEqual([
      'marriage | 2018-06-01 month | Married (June 2018)',
      'career_change | 2020-03-01 month | New job (March 2020)',
    ]);
  });

  it.each(['12/06/2018', '12-06-2018', '12.06.2018'])('keeps only the year of "%s", and the words as they were typed', (digits) => {
    expect(understood(`I got married on ${digits}.`)).toEqual([`marriage | 2018-01-01 year | I got married on ${digits}`]);
  });

  it('keeps only the year when the words leave two months open', () => {
    expect(understood('Between March and June 2018 I changed jobs.')).toEqual([
      'career_change | 2018-01-01 year | Between March and June 2018 I changed jobs',
    ]);
  });

  it('does not take a court case for a wedding', () => {
    expect(understood('I won a court case in June 2018.')).toEqual(['litigation | 2018-06-01 month | I won a court case in June 2018']);
  });

  it('keeps the maximum onboarding narrative inside a 50ms parsing budget', () => {
    const event = 'I changed careers in 2020. ';
    const narrative = event.repeat(Math.floor(5000 / event.length)).slice(0, 5000);
    const started = performance.now();

    const events = deterministicallyStructureNarrative(narrative, 'en');

    expect(performance.now() - started).toBeLessThan(50);
    expect(events.length).toBeGreaterThan(100);
  });
});

describe('prepareOnboardingLifeEvents', () => {
  it('without AI, reads the short month names of the app language', async () => {
    const config: ProviderConfig = {
      engine: 'openai-http',
      model: 'llama3.1',
      privacyMode: 'local_only',
      baseUrl: 'http://localhost:11434/v1',
    };
    const options = { aiConfigured: false, config, language: 'pt' } as const;

    const [wedding] = await prepareOnboardingLifeEvents('Casei em out. 2018.', options);

    expect(wedding).toMatchObject({ date: '2018-10-01', precision: 'month' });
  });
});

describe('describeLifeEvent', () => {
  it('adds what is known of the date, and never a made-up day', () => {
    expect(describeLifeEvent({ description: 'Marriage', date: '2018-01-01', precision: 'year' })).toBe('Marriage (2018)');
    expect(describeLifeEvent({ description: 'Marriage', date: '2018-06-01', precision: 'month' })).toBe('Marriage (June 2018)');
    expect(describeLifeEvent({ description: 'Marriage', date: '2018-06-12', precision: 'exact' })).toBe('Marriage (June 12, 2018)');
    expect(describeLifeEvent({ description: 'A quiet childhood' })).toBe('A quiet childhood');
  });

  it('does not repeat a date the words already say', () => {
    const description = 'I got married in June 2018';
    expect(describeLifeEvent({ description, date: '2018-06-01', precision: 'month' })).toBe(description);
  });

  it('shows that only the year was kept when the date was in digits', () => {
    const description = 'I got married on 12/06/2018';
    expect(describeLifeEvent({ description, date: '2018-01-01', precision: 'year' })).toBe(`${description} (2018)`);
  });
});
