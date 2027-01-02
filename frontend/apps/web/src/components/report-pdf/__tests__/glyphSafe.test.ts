import { describe, expect, it } from 'vitest';
import { glyphSafe } from '../glyphSafe';

describe('glyphSafe', () => {
  it('keeps the Spanish and Portuguese letters the report fonts contain', () => {
    const sentence = 'El año y la mañana de Ñuble; às vezes à noite, À tarde, São João, você';
    expect(glyphSafe(sentence)).toBe(sentence);
  });

  it('still replaces glyphs the report fonts do not contain', () => {
    expect(glyphSafe('Rāśi → Navāṁśa ≈ 5′')).toBe("Rasi -> Navamsa ~ 5'");
  });
});
