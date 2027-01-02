/** What the old books say about each yoga, in the reader's language. */

import type { TFunction } from 'i18next';
import type { YogaData } from '@almamesh/browser/types';

/** The rule names which of several yogas with one title this is: `vipareeta.harsha`. */
const NAMED_BY_RULE = /^(?:vipareeta|parivartana)\./;

/** The key of a yoga in a chart saved before the engine gave it one. */
function savedYogaKey({ name, formation_rules: [first] }: YogaData): string {
  const rule = first?.rule ?? '';
  if (NAMED_BY_RULE.test(rule)) return rule.replace('.', '_');
  return name.replace(/ (?:Raja )?Yoga$/, '').toLowerCase().replace(/[^a-z]+/g, '_');
}

/** The yoga's id in `testdata/yoga-catalog.json`. */
export function yogaKey(yoga: YogaData): string {
  return yoga.key ?? savedYogaKey(yoga);
}

/** One plain sentence on what the tradition says. */
export function yogaMeaning(yoga: YogaData, t: TFunction): string {
  return t(`yogas.glossary.${yogaKey(yoga)}`, { defaultValue: yoga.effects });
}
