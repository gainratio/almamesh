import { describe, expect, it } from 'vitest';
import type { YogaData } from '@almamesh/browser/types';
import { YOGA_GROUP_HEADINGS } from '@almamesh/llm';
import i18n from '../../i18n/config';
import { CATALOG, GOLDEN, goldenYoga, SAVED } from '../../test/yogaFixtures';
import { buildYogaList, type YogaEntry, type YogaLine, type YogaList } from '../yogaList';

const list = (yogas: readonly YogaData[], locale = 'en'): YogaList =>
  buildYogaList(yogas, i18n.getFixedT(locale, 'report'), locale);

const entries = ({ sections }: YogaList): readonly YogaEntry[] =>
  sections.flatMap((section) => section.entries);

const entryOf = (yoga: YogaData, locale = 'en'): YogaEntry => entries(list([yoga], locale))[0];

const badges = (entry: YogaEntry): readonly string[] => entry.badges.map(({ text }) => text);

const textOf = (entry: YogaEntry, kind: YogaLine['kind']): string | undefined =>
  entry.lines.find((line) => line.kind === kind)?.text;

const CANCELLED = goldenYoga('1972-03-10T08:15:00+00:00', 'kemadruma');
const DIFFICULT = goldenYoga('1988-08-08T01:14:00+00:00', 'parivartana_dainya');
const SHAPE = goldenYoga('1972-03-10T08:15:00+00:00', 'pasha');
const GOOD = goldenYoga('1972-03-10T08:15:00+00:00', 'raja');
const MANY_REASONS = goldenYoga('1972-03-10T08:15:00+00:00', 'neecha_bhanga');

describe('buildYogaList', () => {
  it('puts the difficult yogas under their own heading, between the others and the shape', () => {
    const { sections } = list([SHAPE, DIFFICULT, GOOD]);
    expect(sections.map(({ heading, entries: [first] }) => [heading, first.name])).toEqual([
      ['Supportive and mixed patterns', 'Raja Yoga'],
      ['Patterns that ask for care', 'Dainya Parivartana Yoga'],
      ['The overall shape of the chart', 'Pasha Yoga'],
    ]);
  });

  it('uses the headings that an AI is given', () => {
    const { sections } = list([SHAPE, DIFFICULT, GOOD]);
    expect(Object.fromEntries(sections.map(({ group, heading }) => [group, heading]))).toEqual(YOGA_GROUP_HEADINGS);
  });

  it('leaves out a heading with nothing under it', () => {
    expect(list([GOOD]).sections.map(({ group }) => group)).toEqual(['main']);
    expect(list([]).sections).toEqual([]);
  });

  it.each([
    ['en', 'Asks for care'],
    ['es', 'Pide cuidado'],
    ['pt', 'Pede cuidado'],
    ['hi', 'सावधानी माँगता है'],
  ])('says in words, in %s, that a yoga is a difficult one', (locale, label) => {
    expect(entryOf(DIFFICULT, locale).badges[0]).toEqual({ kind: 'nature', text: label });
  });

  it('says what a yoga means, why it is there, and what would weaken it', () => {
    const entry = entryOf(DIFFICULT);
    expect(textOf(entry, 'meaning')).toBe('Setbacks, half-finished plans, and trouble from rivals.');
    expect(textOf(entry, 'reason')).toBe(DIFFICULT.formation_rules[0].description);
    expect(textOf(entry, 'relief')).toBe(
      'The books used here give no rule that cancels it. It is one pattern among many in the chart.',
    );
  });

  it('never shows a cancelled yoga without what cancels it, and gives it no strength', () => {
    const entry = entryOf(CANCELLED);
    expect(badges(entry)).toEqual(['Asks for care', 'Cancelled in this chart']);
    expect(entry.lines.map(({ kind }) => kind)).toEqual(['meaning', 'reason', 'cancels', 'source']);
    expect(textOf(entry, 'cancels')).toBe(
      'The Moon and Jupiter are together in the 9th house. ' +
        'Mars and Venus are in an angle of the chart (the 1st house). ' +
        'Mercury is in an angle from the Moon (the 4th sign from it).',
    );
  });

  it('tells a yoga that is only softened from one that is cancelled', () => {
    const [fact] = CANCELLED.cancellations ?? [];
    const entry = entryOf({ ...CANCELLED, cancellations: [{ ...fact, effect: 'softens' }] });
    expect(badges(entry)).not.toContain('Cancelled in this chart');
    expect(textOf(entry, 'softens')).toBe('The Moon and Jupiter are together in the 9th house.');
    expect(textOf(entry, 'relief')).toBeUndefined();
  });

  it('gives every reason, one sentence each', () => {
    expect(MANY_REASONS.formation_rules).toHaveLength(3);
    expect(textOf(entryOf(MANY_REASONS), 'reason')).toBe(
      MANY_REASONS.formation_rules.map(({ description }) => description).join(' '),
    );
  });

  it('says how clearly the yoga shows, with the points behind the number', () => {
    const entry = entryOf(GOOD);
    expect(badges(entry)).toEqual(['Supportive', 'Shows strongly (82%)', 'Active now']);
    expect(textOf(entry, 'points')).toBe(
      'Jupiter in its own sign (+1), Jupiter in a good house (+1), the Moon in a good house (+1). ' +
        'Total +3 on a scale from −6 to +5.',
    );
  });

  it('gives no strength and no timing to the shape of the whole chart', () => {
    const entry = entryOf(SHAPE);
    expect(badges(entry)).toEqual(['Mixed']);
    expect(entry.lines.map(({ kind }) => kind)).toEqual(['meaning', 'reason', 'source']);
  });

  it('names each source once', () => {
    expect(textOf(entryOf(CANCELLED), 'source')).toBe(
      'Phaladeepika 6.5; BPHS 37.7-13; BPHS 37.11-13; Brihat Jataka 13.3; 300IC 5',
    );
  });

  it('marks a name that is not in the old books', () => {
    expect(badges(entryOf({ ...GOOD, tradition: 'modern' }))).toContain(
      'Modern name, not in the old books',
    );
  });

  it('gives every row of a real chart its own id', () => {
    for (const { yogas } of Object.values(GOLDEN)) {
      const ids = entries(list(yogas)).map(({ id }) => id);
      expect(ids).toHaveLength(yogas.length);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it.each(['en', 'es', 'pt', 'hi'])('has words in %s for everything it says', (locale) => {
    const said = Object.values(GOLDEN).flatMap(({ yogas }) =>
      entries(list(yogas, locale)).flatMap((entry) => [
        ...badges(entry),
        ...entry.lines.flatMap(({ label, text }) => [label, text]),
      ]),
    );
    expect(said.length).toBeGreaterThan(300);
    expect(said.filter((text) => /\{\{|yogas\.|undefined|^\s*$/.test(text))).toEqual([]);
  });

  it('shows a chart saved before yogas had a nature, without guessing one', () => {
    const shown = entries(list(SAVED[0].yogas));
    expect(shown).toHaveLength(SAVED[0].yogas.length);
    for (const entry of shown) {
      expect(entry.badges.map(({ kind }) => kind)).not.toContain('nature');
      expect(textOf(entry, 'reason')).toMatch(/\S/);
    }
  });

  it.each(CATALOG.yogas.filter(({ nature }) => nature === 'challenging').map(({ key }) => key))(
    'never shows %s without what cancels, softens or would weaken it',
    (key) => {
      const entry = entryOf({ ...DIFFICULT, key, cancellations: [] });
      expect(textOf(entry, 'relief')).toMatch(/\S/);
    },
  );
});
