// @vitest-environment node
//
// The calculator pages are what people find through a search engine, so each one
// is the first thing some visitors ever read about AlmaMesh. All 24 (six in
// English, six each in Hindi, Spanish and Portuguese) once said that birth
// details are not sent to a server. The birthplace is: the place search sends
// what you type to Open-Meteo.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, it, expect } from 'vitest';

import { prerender } from '../prerender-entry';
import { getRouteHead } from './routeHead';

const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');

const SLUGS = ['free-kundli', 'birth-chart', 'nakshatra', 'dasha', 'kundli-matching', 'muhurta'] as const;
const TRANSLATED = ['hi', 'es', 'pt'] as const;
type Lang = 'en' | (typeof TRANSLATED)[number];

/** Ways to say "nothing is sent". Most of these were on a live page. */
const SAYS_NOTHING_IS_SENT: Record<Lang, readonly RegExp[]> = {
  en: [/\bno (?:upload|server)/i, /\bnot (?:sen[dt]|upload)/i, /\bnever (?:leave|sen[dt]|upload)/i, /only network feature/i, /\bprivate\b/i],
  hi: [/अपलोड नहीं/, /सर्वर पर नहीं/, /नहीं भेज/, /बाहर नहीं/, /जन्म विवरण[^।]*में ही रह/, /100% निजी/],
  es: [/\bsin (?:subir|enviar)/i, /\bnunca (?:sale|se )/i, /\bno se (?:sube|env[ií]a)/i, /\bprivad[ao]s? en\b/i],
  pt: [/\bsem enviar/i, /\bnunca (?:sai|saem|são)/i, /\bnada é (?:salvo|enviado)/i, /\bprivad[ao]s? no\b/i],
};

/** Once a page brings up where birth details go, it has to name the one place they go. */
const ASKS_WHERE_DETAILS_GO: Record<Lang, RegExp> = {
  en: /store my birth details|stays? (?:on|in) your/i,
  hi: /सर्वर|सुरक्षित है\?|में ही रह|पर ही रह/,
  es: /servidor|privado\?|se quedan? en tu/i,
  pt: /servidor|privado\?|ficam? no seu/i,
};

/** Page text with the head tags and the hidden FAQ data, spaces collapsed. */
async function pageText(lang: Lang, slug: string): Promise<string> {
  const source =
    lang === 'en'
      ? `${getRouteHead(`/${slug}`)?.description} ${(await prerender({ url: `/${slug}` })).html}`
      : readFileSync(path.join(publicDir, lang, slug, 'index.html'), 'utf-8');
  return source.replace(/\s+/g, ' ');
}

const PAGES = (['en', ...TRANSLATED] as const).flatMap((lang) => SLUGS.map((slug) => [lang, slug] as const));

describe('calculator pages say truthfully what leaves the device', () => {
  it('covers all 24 pages', () => {
    expect(PAGES).toHaveLength(24);
  });

  it.each(PAGES)('%s/%s does not say that nothing is sent', async (lang, slug) => {
    const text = await pageText(lang, slug);
    for (const claim of SAYS_NOTHING_IS_SENT[lang]) expect(text).not.toMatch(claim);
  });

  it.each(PAGES)('%s/%s names Open-Meteo if it says where birth details go', async (lang, slug) => {
    const text = await pageText(lang, slug);
    const explains = !ASKS_WHERE_DETAILS_GO[lang].test(text) || text.includes('Open-Meteo');
    expect(explains, 'says where birth details go, but not that the place name goes to Open-Meteo').toBe(true);
  });
});
