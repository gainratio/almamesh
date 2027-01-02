/**
 * Why a yoga is in the chart, said in the reader's language.
 *
 * The engine hands over facts ("Mars rules the 5th house"), not a finished line.
 * The sentences are in `report.json` under `yogas.facts`. In English the result is
 * the engine's own sentence, word for word; `testdata/yoga-reasons.json` checks that.
 */

import type { TFunction } from 'i18next';
import type { YogaFact } from '@almamesh/browser/types';
import { grahaName } from './predictiveEventCopy';

/** The Sun and the Moon take an article inside a sentence ("the Moon", "la Luna"). */
const WITH_ARTICLE: ReadonlySet<string> = new Set(['sun', 'moon']);

/** A planet's name as it stands inside a sentence. */
export function planetInSentence(planet: string, t: TFunction): string {
  return WITH_ARTICLE.has(planet) ? t(`yogas.names.${planet}`) : grahaName(t, planet);
}

/** "4th", "4" or "चौथे", whichever fits before or after the word for house. */
export function ordinal(house: number, t: TFunction): string {
  return t(`yogas.ordinals.${house}`);
}

/** The first letter as a capital, by the rules of the reader's language. */
export function capitalized(sentence: string, locale: string): string {
  return sentence.charAt(0).toLocaleUpperCase(locale) + sentence.slice(1);
}

function clause(fact: YogaFact, t: TFunction, locale: string): string {
  const inWords = new Intl.ListFormat(locale, { type: 'conjunction' });
  const places = fact.houses.map((house) => ordinal(house, t));
  const [ruled, place] = places;
  return t(`yogas.facts.${fact.kind}`, {
    planets: inWords.format(fact.planets.map((planet) => planetInSentence(planet, t))),
    houses: inWords.format(places),
    ruled,
    place,
    number: places.length,
    other: fact.other ? planetInSentence(fact.other, t) : '',
  });
}

/** The facts as one sentence. */
export function sayFacts(facts: readonly YogaFact[], t: TFunction, locale: string): string {
  const clauses = facts.map((fact) => clause(fact, t, locale));
  const last = clauses.at(-1);
  const sentence =
    clauses.length > 1
      ? t('yogas.sentence.many', { before: clauses.slice(0, -1).join(', '), last })
      : t('yogas.sentence.one', { only: last });
  return capitalized(sentence, locale);
}
