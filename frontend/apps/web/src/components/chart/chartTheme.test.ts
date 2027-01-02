import { describe, expect, it } from 'vitest';
import { PLANET_COLORS } from '@almamesh/constants';

import { chartTheme, planetInk } from './chartTheme';

/** The least contrast at which small text can be read (WCAG AA). */
const READABLE_CONTRAST = 4.5;

/** WCAG relative luminance of a `#RRGGBB` colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(one: string, other: string): number {
  const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

describe('planetInk on screen', () => {
  const { cellFill, lagnaFill } = chartTheme('screen');

  // Saturn, Ketu and Mars used to be 2.5:1, 2.9:1 and 3.5:1.
  it.each(Object.entries(PLANET_COLORS))('%s can be read in every house', (_planet, color) => {
    const ink = planetInk(color, 'screen');
    for (const fill of [cellFill, lagnaFill]) {
      expect(contrast(ink, fill)).toBeGreaterThanOrEqual(READABLE_CONTRAST);
    }
  });

  it.each(['sun', 'moon', 'jupiter'] as const)('%s is bright enough already, so it keeps its colour', (planet) => {
    expect(planetInk(PLANET_COLORS[planet], 'screen')).toBe(PLANET_COLORS[planet]);
  });
});
