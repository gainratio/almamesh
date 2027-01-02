// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { buildCityData } from '../../../../../../scripts/generate-cities.mjs';
import manifest from '../../../data/cities.manifest.json';
import { LISTED_POPULATION } from '../cityMatch';

const shipped = (name: string): unknown => JSON.parse(readFileSync(resolve(__dirname, '../../../../public/cities', name), 'utf8'));

describe('the city files that ship', () => {
  const { rows, otherNames } = buildCityData();

  it('are what scripts/generate-cities.mjs makes from the GeoNames data in the repository', () => {
    const parts = Array.from({ length: manifest.parts }, (_, index) => shipped(`cities-part-${String(index).padStart(2, '0')}.json`));
    expect(parts.flat()).toEqual(rows);
    expect(shipped('other-names.json')).toEqual(otherNames);
  });

  it('put a city in the state it is in today, also where a country has numbered its states anew', () => {
    const stateOf = (name: string, country: string): string | undefined => rows.find(({ n, cc }) => n === name && cc === country)?.s;
    expect(stateOf('Hanoi', 'VN')).toBe('Hanoi');
    expect(stateOf('Ho Chi Minh City', 'VN')).toBe('Ho Chi Minh City (HCMC)');
    expect(stateOf('Drammen', 'NO')).toBe('Buskerud');
    expect(stateOf('Mumbai', 'IN')).toBe('Maharashtra');
  });

  it('hold only places with more people than LISTED_POPULATION', () => {
    expect(LISTED_POPULATION).toBe(15_000);
    expect(Math.min(...rows.map(({ p }) => p))).toBeGreaterThan(LISTED_POPULATION);
  });
});
