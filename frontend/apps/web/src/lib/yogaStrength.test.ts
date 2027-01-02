import { describe, expect, it } from 'vitest';
import type { YogaData, YogaStrengthFactor } from '@almamesh/browser/types';
import { hasStrength, signedMark, yogaStrength } from './yogaStrength';

const factor = (planet: string, value: string, mark: number): YogaStrengthFactor => ({
  factor_type: 'dignity',
  planet,
  value,
  basis: 'test',
  mark,
});

const mkYoga = (over: Partial<YogaData>): YogaData => ({
  name: 'Test Yoga',
  display_name: 'Test Yoga',
  category: 'auspicious',
  description: '',
  effects: '',
  grade: 'strong',
  strength_factors: [factor('jupiter', 'exalted', 1)],
  planets_involved: ['jupiter'],
  houses_involved: [1],
  planetary_signature: 'sig',
  formation_rules: [{ rule: 'r', description: 'd', source: 's', planets: [], houses: [] }],
  ...over,
});

describe('signedMark', () => {
  it('formats with an explicit sign and a true minus glyph', () => {
    expect(signedMark(2)).toBe('+2');
    expect(signedMark(1)).toBe('+1');
    expect(signedMark(-1)).toBe('−1'); // U+2212 MINUS SIGN, not hyphen
    expect(signedMark(-3)).toBe('−3');
  });

  it('gives nought no sign', () => {
    expect(signedMark(0)).toBe('0');
  });
});

describe('hasStrength', () => {
  it('is true only when the calibrated fields are present', () => {
    expect(hasStrength(mkYoga({ strength_pct: 91, strength_tier: 'structural' }))).toBe(true);
    expect(hasStrength(mkYoga({}))).toBe(false); // older stored bundle
    expect(hasStrength(mkYoga({ strength_pct: undefined }))).toBe(false);
  });
});

describe('yogaStrength', () => {
  it('gives the total, both ends of its scale, and the points it is made of', () => {
    const s = yogaStrength(
      mkYoga({
        net_marks: 3,
        max_favorable: 5,
        max_unfavorable: 6,
        strength_factors: [
          factor('jupiter', 'exalted', 1),
          factor('jupiter', 'kendra (house 1)', 1),
          factor('moon', 'neutral', 0), // counts for nothing, so it is left out
          factor('moon', 'kendra (house 4)', 1),
        ],
      }),
    );
    expect([s.net, s.min, s.max]).toEqual([3, -6, 5]);
    expect(s.entries.map((e) => e.mark)).toEqual([1, 1, 1]);
  });

  it('keeps both ends when the total is negative (the scale does not flip)', () => {
    const s = yogaStrength(
      mkYoga({
        net_marks: -2,
        max_favorable: 2,
        max_unfavorable: 2,
        strength_factors: [factor('sun', 'debilitated', -1), factor('sun', 'dusthana (house 6)', -1)],
      }),
    );
    expect([s.net, s.min, s.max]).toEqual([-2, -2, 2]);
  });
});
