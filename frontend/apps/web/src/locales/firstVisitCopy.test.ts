import { describe, it, expect } from 'vitest';
import { DEMO_CHART } from '../lib/demoChart';
import enCommon from './en/common.json';
import enLanding from './en/landing.json';
import enOnboarding from './en/onboarding.json';
import esCommon from './es/common.json';
import esLanding from './es/landing.json';
import esOnboarding from './es/onboarding.json';
import hiCommon from './hi/common.json';
import hiLanding from './hi/landing.json';
import hiOnboarding from './hi/onboarding.json';
import ptCommon from './pt/common.json';
import ptLanding from './pt/landing.json';
import ptOnboarding from './pt/onboarding.json';

/**
 * Everything a first-time visitor reads before they have a chart, in every
 * language: the first screen, the download and progress messages, and the
 * screens for blocked or missing storage. None of it may use a word the visitor
 * would have to look up.
 */
const firstVisitCopy = (
  landing: typeof enLanding | typeof esLanding,
  common: typeof enCommon | typeof esCommon,
  onboarding: typeof enOnboarding | typeof esOnboarding,
) => ({
  'first screen': landing.hero,
  'name and birth questions': [onboarding.name, onboarding.birth_date, onboarding.location, onboarding.birth_time],
  'birthplace search': common.location,
  'progress messages': onboarding.generating,
  'failed chart': onboarding.error,
  'blocked storage': common.storage_blocked,
  'unreadable storage': common.storage_unavailable,
  'private window': common.storage_in_memory,
  'second tab': common.engine_other_tab,
  'older download': common.engine_rollback,
});

const LANGUAGES = {
  en: firstVisitCopy(enLanding, enCommon, enOnboarding),
  es: firstVisitCopy(esLanding, esCommon, esOnboarding),
  pt: firstVisitCopy(ptLanding, ptCommon, ptOnboarding),
  hi: firstVisitCopy(hiLanding, hiCommon, hiOnboarding),
};

const ENGINEERING_TERMS = new RegExp(
  [
    'WASM|WebAssembly|OPFS|SQLite|DE421|\\bJPL\\b|Skyfield|Pyodide|Python',
    'deterministic|sidereal|ayanamsa|runtime|cached?\\b|server call',
    '\\bengine\\b|\\bmotor\\b|इंजन|रनटाइम',
    'database|base de datos|banco de dados|डेटाबेस',
    'HTTPS|metadata|metadatos|metadados|मेटाडेटा',
  ].join('|'),
  'i',
);

describe.each(Object.entries(LANGUAGES))('what a first-time visitor reads (%s)', (_language, screens) => {
  it.each(Object.entries(screens))('%s: no engineering terms', (_screen, copy) => {
    expect(JSON.stringify(Object.values(copy))).not.toMatch(ENGINEERING_TERMS);
  });
});

it('the example card names the signs and birth star of the example chart', () => {
  const { lagna, planets } = DEMO_CHART;
  expect(enLanding.hero.sample.signs.map(({ value }) => value)).toEqual([
    lagna.sign,
    planets.moon.sign,
    planets.moon.nakshatra,
    planets.sun.sign,
  ]);
});
