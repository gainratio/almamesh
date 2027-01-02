import { describe, expect, it } from 'vitest';
import {
  predictionClaims,
  reflectionIssues,
  type ReflectionLanguage,
} from '@almamesh/llm/reflection';
import i18n from '../../i18n/config';
import enReport from '../../locales/en/report.json';
import esReport from '../../locales/es/report.json';
import hiReport from '../../locales/hi/report.json';
import ptReport from '../../locales/pt/report.json';
import { CATALOG, GOLDEN, SAVED } from '../../test/yogaFixtures';
import { yogaKey, yogaMeaning } from '../yogaGlossary';

const REPORTS: readonly (readonly [ReflectionLanguage, typeof enReport])[] = [
  ['en', enReport],
  ['es', esReport],
  ['pt', ptReport],
  ['hi', hiReport],
];

/** Every string under `value`, with the path to it. */
function texts(value: unknown, path = ''): readonly (readonly [string, string])[] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, child]) => texts(child, `${path}.${key}`));
}

describe('the words for yogas', () => {
  it.each(REPORTS)('explain in %s every yoga the engine can find, and no other', (_, report) => {
    expect(Object.keys(report.yogas.glossary)).toEqual(CATALOG.yogas.map(({ key }) => key));
  });

  it('say in English what the engine says', () => {
    const fromEngine = CATALOG.yogas.map(({ key, effects }) => [key, `${effects}.`]);
    expect(Object.entries(enReport.yogas.glossary)).toEqual(fromEngine);
  });

  it.each(REPORTS)('tell in %s what would weaken each yoga that has such a rule', (_, report) => {
    const weakened = CATALOG.yogas.filter(({ weakeners }) => weakeners.length > 0);
    expect(Object.keys(report.yogas.relief).sort()).toEqual(
      ['none', ...weakened.map(({ key }) => key)].sort(),
    );
  });

  it.each(REPORTS)('stay calm in %s and foretell nothing', (language, report) => {
    for (const [path, text] of texts(report.yogas)) {
      expect(predictionClaims(text, language), path).toEqual([]);
      expect(reflectionIssues(text), path).toEqual([]);
    }
  });

  it.each(REPORTS)('are the same in %s on the screen and in the PDF', (_, report) => {
    expect(report.pdf.yogas_intro).toBe(report.yogas.primer);
  });
});

describe('yogaKey', () => {
  it('works out the key from the name when the chart has none', () => {
    const older = Object.values(GOLDEN)
      .flatMap(({ yogas }) => yogas)
      .filter(({ category }) => category !== 'nabhasa');
    expect(older.length).toBeGreaterThan(50);
    for (const yoga of older) {
      expect(yogaKey({ ...yoga, key: undefined })).toBe(yoga.key);
    }
  });
});

describe('yogaMeaning', () => {
  const inSpanish = i18n.getFixedT('es', 'report');

  it('reads a chart saved before yogas had a key in the reader’s language', () => {
    const meanings = SAVED.flatMap(({ yogas }) => yogas.map((yoga) => yogaMeaning(yoga, inSpanish)));
    const spanish = new Set(Object.values(esReport.yogas.glossary));
    expect(meanings.length).toBeGreaterThan(20);
    expect(meanings.filter((meaning) => !spanish.has(meaning))).toEqual([]);
  });

  it('keeps the engine’s own words for a yoga it does not know', () => {
    const [yoga] = SAVED[0].yogas;
    const unknown = { ...yoga, key: 'brand_new', effects: 'Something new' };
    expect(yogaMeaning(unknown, inSpanish)).toBe('Something new');
  });
});
