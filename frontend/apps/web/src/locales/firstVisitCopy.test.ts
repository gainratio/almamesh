import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import type { Language } from '@almamesh/store';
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

interface Catalogs {
  readonly common: typeof enCommon | typeof esCommon;
  readonly landing: typeof enLanding | typeof esLanding;
  readonly onboarding: typeof enOnboarding | typeof esOnboarding;
}

const CATALOGS: Record<Language, Catalogs> = {
  en: { common: enCommon, landing: enLanding, onboarding: enOnboarding },
  es: { common: esCommon, landing: esLanding, onboarding: esOnboarding },
  pt: { common: ptCommon, landing: ptLanding, onboarding: ptOnboarding },
  hi: { common: hiCommon, landing: hiLanding, onboarding: hiOnboarding },
};

/**
 * Everything a first-time visitor reads before they have a chart: the first
 * screen, the download and progress messages, and the screens for blocked or
 * missing storage. None of it may use a word the visitor would have to look up.
 */
const firstVisitCopy = ({ common, landing, onboarding }: Catalogs) => ({
  'first screen': landing.hero,
  'what you get': landing.what,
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

interface Facts {
  /** The reset button deletes the charts. It does not keep them. */
  readonly resetDeletesCharts: RegExp;
  /** The button offered with an older download deletes the version already here. */
  readonly deletesTheVersionHere: RegExp;
  /** The place search sends what is typed, and Open-Meteo sees the IP address. */
  readonly openMeteoSeesIpAddress: RegExp;
  /** What a first visit downloads, up to the first chart: 35.8 MB, of which the chart program is 28.4. */
  readonly downloadSize: string;
}

/** Facts a translation could turn around without anyone here noticing. */
const FACTS: Record<Language, Facts> = {
  en: {
    resetDeletesCharts: /deletes everything .*, including your charts,/,
    deletesTheVersionHere: /Only delete the version you already have if you trust/,
    openMeteoSeesIpAddress: /goes to Open-Meteo, .* can also see your IP address/,
    downloadSize: 'downloads AlmaMesh, about 36 MB',
  },
  es: {
    resetDeletesCharts: /borra todo .*, incluidas tus cartas,/,
    deletesTheVersionHere: /Borra la versión que ya tienes solo si confías/,
    openMeteoSeesIpAddress: /va a Open-Meteo, .* también puede ver tu dirección IP/,
    downloadSize: 'descarga AlmaMesh, unos 36 MB',
  },
  pt: {
    resetDeletesCharts: /apaga tudo .*, inclusive seus mapas,/,
    deletesTheVersionHere: /Apague a versão que você já tem somente se confiar/,
    openMeteoSeesIpAddress: /vai para o Open-Meteo, .* também pode ver seu endereço IP/,
    downloadSize: 'baixa o AlmaMesh, cerca de 36 MB',
  },
  hi: {
    resetDeletesCharts: /सब कुछ मिटा देता है, आपकी कुंडलियाँ भी,/,
    deletesTheVersionHere: /जो वर्ज़न आपके पास है, उसे तभी हटाएँ/,
    openMeteoSeesIpAddress: /Open-Meteo को जाता है, .*आपका IP पता भी दिख सकता है/,
    downloadSize: 'AlmaMesh को डाउनलोड करता है, जो लगभग 36 MB',
  },
};

describe.each(Object.keys(CATALOGS) as Language[])('what a first-time visitor reads (%s)', (language) => {
  const { common, landing } = CATALOGS[language];
  const facts = FACTS[language];

  it.each(Object.entries(firstVisitCopy(CATALOGS[language])))('%s: no engineering terms', (_screen, copy) => {
    expect(JSON.stringify(Object.values(copy))).not.toMatch(ENGINEERING_TERMS);
  });

  it('warns that the reset deletes the charts', () => {
    expect(common.error_boundary.reset_hint).toMatch(facts.resetDeletesCharts);
  });

  it('says which version is deleted when an older one is offered', () => {
    expect(common.engine_rollback.warning).toMatch(facts.deletesTheVersionHere);
  });

  it('says where the typed birthplace goes, and that the service sees the IP address', () => {
    expect(common.location.offline_hint).toMatch(facts.openMeteoSeesIpAddress);
  });

  it('says how much the first visit downloads', () => {
    expect(landing.features.items[0]?.body).toContain(facts.downloadSize);
  });
});

it('gives AI assistants the same download size', () => {
  expect(readFileSync('public/llms.txt', 'utf-8')).toContain(FACTS.en.downloadSize);
});
