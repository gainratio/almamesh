import { describe, it, expect } from 'vitest';
import { DEMO_CHART } from '../lib/demoChart';
import en from './en/landing.json';
import es from './es/landing.json';
import hi from './hi/landing.json';
import pt from './pt/landing.json';

/**
 * The first screen speaks to the visitor, not to an engineer: the example card
 * shows what the person gets, in words they already know.
 */
const ENGINEERING_TERMS =
  /WASM|WebAssembly|OPFS|SQLite|DE421|\bJPL\b|Skyfield|Pyodide|Python|byte|deterministic|sidereal|ayanamsa|engine|server call/i;

describe.each(Object.entries({ en, es, pt, hi }))('landing first screen (%s)', (_language, { hero }) => {
  it('uses no engineering terms', () => {
    expect(JSON.stringify(hero)).not.toMatch(ENGINEERING_TERMS);
  });
});

it('names the signs, birth star and period of the sample chart', () => {
  const { lagna, planets, dashas } = DEMO_CHART;
  const { signs, period } = en.hero.sample;
  expect(signs.map(({ value }) => value)).toEqual([
    lagna.sign,
    planets.moon.sign,
    planets.moon.nakshatra,
    planets.sun.sign,
  ]);
  expect(period.toLowerCase()).toBe(`${dashas.current_maha?.lord} mahadasha`);
});
