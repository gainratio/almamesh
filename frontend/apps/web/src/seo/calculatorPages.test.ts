// @vitest-environment node
//
// The calculator pages are what people find through a search engine, so each one
// is the first thing some visitors ever read about AlmaMesh. All 24 (six in
// English, six each in Hindi, Spanish and Portuguese) once said that birth
// details are not sent to a server, and most of them promised something the app
// does not do. Every line here is something the app can show a visitor.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, it, expect } from 'vitest';

import { prerender } from '../prerender-entry';
import { getRouteHead } from './routeHead';

const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');

const SLUGS = ['free-kundli', 'birth-chart', 'nakshatra', 'dasha', 'kundli-matching', 'muhurta'] as const;
const TRANSLATED = ['hi', 'es', 'pt'] as const;
const LANGS = ['en', ...TRANSLATED] as const;
type Lang = (typeof LANGS)[number];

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

/** The app shows the birth star but not its ruler or deity, and nothing is free "forever" or "100%". */
const PROMISED_ON_EVERY_PAGE_ONCE: Record<Lang, readonly RegExp[]> = {
  en: [/ruling (?:graha|planet)|planetary lord|\bdeity\b/i, /100 ?%|\bforever\b/i],
  hi: [/नक्षत्र स्वामी/, /100 ?%|हमेशा/],
  es: [/planeta regente/i, /100 ?%|para siempre/i],
  pt: [/planeta regente/i, /100 ?%|para sempre/i],
};

/** The only way to a written reading. Without these words a page may not speak of one. */
const NEEDS_YOUR_OWN_AI: Record<Lang, string> = {
  en: 'your own AI',
  hi: 'अपना AI',
  es: 'tu propia IA',
  pt: 'sua própria IA',
};

/** Two people's navamsas are not compared, and a period's planet is not placed in one. */
const PAGES_WITHOUT_NAVAMSA = ['dasha', 'kundli-matching'] as const;
const NAVAMSA = /navamsa|\bD9\b|नवांश/i;

/** /muhurta offered to find a date for a wedding. Nothing in the app picks a date, so the page says that first. */
const PICKS_NO_DATES: Record<Lang, string> = {
  en: 'AlmaMesh does not find muhurtas.',
  hi: 'AlmaMesh मुहूर्त नहीं निकालता।',
  es: 'AlmaMesh no busca muhurtas.',
  pt: 'O AlmaMesh não procura muhurtas.',
};
const OFFERS_A_MUHURTA: Record<Lang, RegExp> = {
  en: /calculator|auspicious|\btithi\b|\bvara\b|tara bala/i,
  hi: /कैलकुलेटर|मुहूर्त (?:देखें|जानें|रिपोर्ट)|वार की/,
  es: /calculadora|calendario panchang|auspicios|electiva|\btithi\b/i,
  pt: /calculadora|calendário panchang|auspicios|eletiva|\btithi\b/i,
};

const staticPage = (lang: Lang, slug: string): string =>
  readFileSync(path.join(publicDir, lang, slug, 'index.html'), 'utf-8');

/** Page text with the head tags and the hidden FAQ data, spaces collapsed. */
async function pageText(lang: Lang, slug: string): Promise<string> {
  const head = getRouteHead(`/${slug}`);
  const source =
    lang === 'en'
      ? `${head?.title} ${head?.description} ${(await prerender({ url: `/${slug}` })).html}`
      : staticPage(lang, slug);
  return source.replace(/\s+/g, ' ');
}

/** The page itself, without the menu and the footer that every page has. */
const mainPart = (text: string): string => text.slice(text.indexOf('<main'), text.indexOf('</main>'));

interface FaqData {
  readonly '@type': string;
  readonly mainEntity: readonly { readonly name: string; readonly acceptedAnswer: { readonly text: string } }[];
}

/** The questions a page hands to search engines. */
const faqData = (html: string): FaqData =>
  JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]) as FaqData;

const addressOf = (lang: Lang, slug: string): string => (lang === 'en' ? `/${slug}` : `/${lang}/${slug}/`);

const PAGES = LANGS.flatMap((lang) => SLUGS.map((slug) => [lang, slug] as const));
const STATIC_PAGES = TRANSLATED.flatMap((lang) => SLUGS.map((slug) => [lang, slug] as const));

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

  it.each(PAGES)('%s/%s links to the privacy policy in its text', async (lang, slug) => {
    const address = lang === 'en' ? '/privacy' : `/privacy?lang=${lang}`;
    expect(mainPart(await pageText(lang, slug))).toContain(`href="${address}"`);
  });
});

describe('calculator pages promise only what the app does', () => {
  it.each(PAGES)('%s/%s promises no ruler or deity of the star, and nothing "forever"', async (lang, slug) => {
    const text = await pageText(lang, slug);
    for (const promise of PROMISED_ON_EVERY_PAGE_ONCE[lang]) expect(text).not.toMatch(promise);
  });

  it.each(PAGES)('%s/%s says that a written reading needs your own AI', async (lang, slug) => {
    expect(await pageText(lang, slug)).toContain(NEEDS_YOUR_OWN_AI[lang]);
  });

  it.each(LANGS.flatMap((lang) => PAGES_WITHOUT_NAVAMSA.map((slug) => [lang, slug] as const)))(
    '%s/%s promises no navamsa',
    async (lang, slug) => {
      expect(await pageText(lang, slug)).not.toMatch(NAVAMSA);
    },
  );

  it.each(LANGS)('%s/muhurta says that AlmaMesh picks no dates, and does not offer one', async (lang) => {
    const text = await pageText(lang, 'muhurta');
    expect(text).toContain(PICKS_NO_DATES[lang]);
    expect(text).not.toMatch(OFFERS_A_MUHURTA[lang]);
  });
});

/** The app's own label in one language, such as `people.add_person` in settings.json. */
const label = (lang: Lang, file: string, key: string): unknown =>
  key.split('.').reduce<unknown>(
    (node, part) => (node as Record<string, unknown>)[part],
    JSON.parse(readFileSync(path.join(publicDir, '../src/locales', lang, `${file}.json`), 'utf-8')),
  );

/** Two pages tell the reader which buttons to press. A button that is renamed has to take its page along. */
const BUTTONS = [
  ['kundli-matching', 'mesh', 'page.manage'],
  ['kundli-matching', 'settings', 'people.this_is_me'],
  ['kundli-matching', 'settings', 'people.add_person'],
  ['muhurta', 'dashboard', 'actions.time_travel'],
] as const;

describe('the steps on a page name buttons the way the app does', () => {
  it.each(LANGS.flatMap((lang) => BUTTONS.map((button) => [lang, ...button] as const)))(
    '%s/%s: %s %s',
    async (lang, slug, file, key) => {
      expect(await pageText(lang, slug)).toContain(`“${label(lang, file, key)}”`);
    },
  );
});

/** What others show about these pages: preview cards, the summary for AI assistants, and the site's keywords. */
const SPOKEN_ABOUT_ELSEWHERE = ['../scripts/generate-og-images.mjs', 'llms.txt', '../index.html'] as const;
const OFFERS_MORE_THAN_THE_PAGES =
  /auspicious|shubh|शुभ मुहूर्त|panchang|muhurta calculator|electiva|eletiva|ruling planet|only in your browser/i;

describe('what is said about the calculator pages elsewhere promises no more than they do', () => {
  it.each(SPOKEN_ABOUT_ELSEWHERE)('%s', (file) => {
    expect(readFileSync(path.join(publicDir, file), 'utf-8')).not.toMatch(OFFERS_MORE_THAN_THE_PAGES);
  });
});

describe('each calculator page leads to the same page in the other languages', () => {
  it.each(PAGES)('%s/%s', async (lang, slug) => {
    const text = await pageText(lang, slug);
    for (const other of LANGS.filter((code) => code !== lang)) {
      expect(text).toContain(`href="${addressOf(other, slug)}" lang="${other}"`);
    }
  });
});

describe('each calculator page hands its questions to search engines', () => {
  it.each(PAGES)('%s/%s', async (lang, slug) => {
    const { '@type': type, mainEntity } = faqData(await pageText(lang, slug));
    expect(type).toBe('FAQPage');
    expect(mainEntity).not.toHaveLength(0);
  });
});

// A static page holds its title and description three times each and its
// questions twice: once to read, once as data for search engines.
describe('the static pages say the same thing everywhere they say it', () => {
  const meta = (html: string, name: string): string | undefined =>
    html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)">`))?.[1];

  it.each(STATIC_PAGES)('%s/%s has one title and one description, sized for a search result', (lang, slug) => {
    const html = staticPage(lang, slug);
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    const description = meta(html, 'description') ?? '';
    expect([meta(html, 'og:title'), meta(html, 'twitter:title')]).toEqual([title, title]);
    expect([meta(html, 'og:description'), meta(html, 'twitter:description')]).toEqual([description, description]);
    expect(title.length).toBeGreaterThanOrEqual(15);
    expect(title.length).toBeLessThanOrEqual(70);
    expect(description.length).toBeGreaterThanOrEqual(50);
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it.each(STATIC_PAGES)('%s/%s shows the questions it hands to search engines', (lang, slug) => {
    const html = staticPage(lang, slug);
    const shown = [...html.matchAll(/<h3>([^<]+)<\/h3>\s*<p>([^<]+)<\/p>/g)].map(([, question, answer]) => [question, answer]);
    expect(shown).toEqual(faqData(html).mainEntity.map(({ name, acceptedAnswer }) => [name, acceptedAnswer.text]));
  });
});
