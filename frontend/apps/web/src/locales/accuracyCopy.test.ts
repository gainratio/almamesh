import { describe, expect, it } from 'vitest';

import enDashboard from './en/dashboard.json';
import enLanding from './en/landing.json';
import esDashboard from './es/dashboard.json';
import esLanding from './es/landing.json';
import hiDashboard from './hi/dashboard.json';
import hiLanding from './hi/landing.json';
import ptDashboard from './pt/dashboard.json';
import ptLanding from './pt/landing.json';

/**
 * The accuracy claim, on the landing page and under every AI reading. The tests
 * compare the planets and the rising sign with astropy. Only the planets agree
 * to 0.05 arcseconds: the rising sign differs by up to 26 in one test chart. And
 * only the Sun has been compared with JPL Horizons, so that is not a check to claim.
 */
const CLAIMS = {
  en: { planets: 'planet positions', difference: '0.05', texts: [enLanding, enDashboard] },
  es: { planets: 'posiciones de los planetas', difference: '0,05', texts: [esLanding, esDashboard] },
  pt: { planets: 'posições dos planetas', difference: '0,05', texts: [ptLanding, ptDashboard] },
  hi: { planets: 'ग्रहों की स्थितिय', difference: '0.05', texts: [hiLanding, hiDashboard] },
} as const;

describe.each(Object.entries(CLAIMS))('the accuracy claim (%s)', (_language, { planets, difference, texts }) => {
  const [landing, dashboard] = texts;

  it.each([
    ['landing page', landing.trust.points[1]],
    ['under a reading', dashboard.grounding.point_validated],
  ])('%s: is about planet positions, checked with astropy', (_place, claim) => {
    const text = claim?.toLowerCase();
    expect(text).toContain(planets);
    expect(text).toContain('astropy');
    expect(text).toContain(difference);
    expect(text).not.toContain('horizons');
  });
});
