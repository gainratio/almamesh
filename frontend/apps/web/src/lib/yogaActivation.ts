/**
 * Which periods running today touch a yoga, in the reader's language. The engine
 * (`almamesh.yogas.activation`) has worked it all out; this only says it.
 */

import type { TFunction } from 'i18next';
import type {
  YogaAspectLink,
  YogaDashaActivation,
  YogaDashaLevel,
  YogaMitigatingFactor,
} from '@almamesh/browser/types';
import { ordinal, planetInSentence } from './yogaFacts';

/** An aspect to the first house from a planet is the planet's own sign: they are together. */
const SAME_SIGN = 1;

/** "Jupiter (Mahā-daśā)", or a chain of rulers: "Venus → Mars (Antar-daśā)". */
function period(planets: readonly string[], level: YogaDashaLevel, t: TFunction): string {
  return t('yogas.activation.period', {
    planets: planets.map((planet) => planetInSentence(planet, t)).join(' → '),
    level: t(`dasha.${level}`),
  });
}

function aspect({ lord, level, target, house_offset: offset }: YogaAspectLink, t: TFunction): string {
  return t(`yogas.activation.${offset === SAME_SIGN ? 'with' : 'looks_at'}`, {
    lord: planetInSentence(lord, t),
    level: t(`dasha.${level}`),
    target: planetInSentence(target, t),
    place: ordinal(offset, t),
  });
}

function mitigation({ kind, planet, house }: YogaMitigatingFactor, t: TFunction): string {
  return t(`yogas.activation.mitigation.${kind}`, {
    planet: planet ? planetInSentence(planet, t) : '',
    house: house ? ordinal(house, t) : '',
  });
}

/** The status first, then one sentence for each way a running period reaches the yoga. */
export function sayActivation(activation: YogaDashaActivation, t: TFunction): string {
  const found: Readonly<Record<string, readonly string[]>> = {
    direct: activation.direct_lords.map(({ lord, level }) => period([lord], level, t)),
    dispositor: activation.dispositor_chains.map(({ chain, level }) => period(chain, level, t)),
    aspect: activation.aspect_links.map((link) => aspect(link, t)),
    mitigating: activation.mitigating_factors.map((factor) => mitigation(factor, t)),
  };
  return [
    t('yogas.sentence.one', { only: t(`yogas.activation.status.${activation.status}`) }),
    ...Object.entries(found)
      .filter(([, items]) => items.length > 0)
      .map(([way, items]) => t(`yogas.activation.${way}`, { items: items.join('; ') })),
  ].join(' ');
}
