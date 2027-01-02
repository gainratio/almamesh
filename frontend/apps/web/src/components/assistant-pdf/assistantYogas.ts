/**
 * What the file says about the chart's yogas, and the only place that decides it:
 * the lines returned here are printed as they are, under the heading "Yogas".
 */
import type { SanitizedChart } from '@almamesh/llm';

import type { AssistantSection } from './types';

type Yoga = SanitizedChart['yogas'][number];

const withoutFullStop = (text: string): string => text.replace(/\.$/, '');

/** Uses the short name: the engine's `display_name` ends in the reason, which the line gives anyway. */
function yogaLine({ name, grade, planets_involved: planets, formation_rules: reasons }: Yoga): string {
  const why = reasons.map(({ description }) => withoutFullStop(description)).join('; ');
  return `- ${name} [${grade}] (planets: ${planets.join(', ')}): ${why}`;
}

export function yogasSection({ yogas }: SanitizedChart): AssistantSection {
  return { heading: 'Yogas', lines: [`Yogas found in this chart: ${yogas.length}`, ...yogas.map(yogaLine)] };
}
