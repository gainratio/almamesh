import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { YogaFact } from '@almamesh/browser/types';
import { reflectionIssues } from '@almamesh/llm/reflection';
import i18n from '../../i18n/config';
import { sayFacts } from '../yogaFacts';

interface Reason {
  /** The engine's own sentence. */
  readonly english: string;
  readonly facts: readonly YogaFact[];
}

/** One example of every sentence the engine can make. Written by `tests.regen_yoga_catalog`. */
const REASONS: readonly Reason[] = JSON.parse(
  readFileSync(resolve(__dirname, '../../../../../../testdata/yoga-reasons.json'), 'utf8'),
) as Reason[];

const say = (facts: readonly YogaFact[], locale: string): string =>
  sayFacts(facts, i18n.getFixedT(locale, 'report'), locale);

const TOGETHER: YogaFact = { kind: 'share_house', planets: ['mars', 'jupiter'], houses: [2] };
const MOON_RULES: YogaFact = { kind: 'rules_house', planets: ['moon'], houses: [4] };

describe('sayFacts', () => {
  it('says every reason in English exactly as the engine does', () => {
    expect(REASONS.length).toBeGreaterThan(100);
    for (const { facts, english } of REASONS) {
      expect(say(facts, 'en')).toBe(english);
    }
  });

  it.each([
    ['en', 'Mars and Jupiter are together in the 2nd house.'],
    ['es', 'Marte y Júpiter están juntos en la casa 2.'],
    ['pt', 'Marte e Júpiter estão juntos na casa 2.'],
    ['hi', 'मंगल और बृहस्पति दूसरे भाव में साथ हैं।'],
  ])('says one fact in %s', (locale, sentence) => {
    expect(say([TOGETHER], locale)).toBe(sentence);
  });

  it.each([
    ['en', 'The Moon rules the 4th house, and Mars and Jupiter are together in the 2nd house.'],
    ['es', 'La Luna rige la casa 4, y Marte y Júpiter están juntos en la casa 2.'],
    ['pt', 'A Lua rege a casa 4, e Marte e Júpiter estão juntos na casa 2.'],
    ['hi', 'चंद्र चौथे भाव का स्वामी है, और मंगल और बृहस्पति दूसरे भाव में साथ हैं।'],
  ])('joins two facts in %s', (locale, sentence) => {
    expect(say([MOON_RULES, TOGETHER], locale)).toBe(sentence);
  });

  it.each(['es', 'pt', 'hi'])('has its own words in %s for every reason', (locale) => {
    for (const { facts, english } of REASONS) {
      const sentence = say(facts, locale);
      expect(sentence, english).not.toBe(english);
      expect(sentence, english).not.toMatch(/\{\{|yogas\.|undefined/);
      expect(reflectionIssues(sentence), english).toEqual([]);
    }
  });
});
