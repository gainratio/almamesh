import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useLanguageStore, type Language } from '@almamesh/store';

import i18n from '../../../i18n/config';
import { LandingFooter } from './LandingFooter';

const CALCULATORS = ['free-kundli', 'birth-chart', 'nakshatra', 'dasha', 'kundli-matching', 'muhurta'];

/** The first calculator's name, and the last of our own links, in each language. */
const LABELS: Record<Language, { menu: string; kundli: string; openSource: string }> = {
  en: { menu: 'More pages', kundli: 'Free kundli', openSource: 'Our open-source projects' },
  es: { menu: 'Más páginas', kundli: 'Kundli gratis', openSource: 'Nuestros proyectos de código abierto' },
  pt: { menu: 'Mais páginas', kundli: 'Kundli grátis', openSource: 'Nossos projetos de código aberto' },
  hi: { menu: 'और पेज', kundli: 'मुफ़्त कुंडली', openSource: 'हमारे ओपन सोर्स प्रोजेक्ट' },
};

async function renderMenu(language: Language): Promise<HTMLElement> {
  useLanguageStore.setState({ language });
  await i18n.changeLanguage(language);
  render(<LandingFooter />, { wrapper: MemoryRouter });
  return screen.getByRole('navigation', { name: LABELS[language].menu });
}

describe('LandingFooter', () => {
  it.each(Object.keys(LABELS) as Language[])('names its menu and its links in %s', async (language) => {
    const menu = await renderMenu(language);
    const { kundli, openSource } = LABELS[language];
    expect(within(menu).getByRole('link', { name: kundli })).toBeTruthy();
    expect(within(menu).getByRole('link', { name: openSource })).toBeTruthy();
  });

  // The calculators are separate pages in each language, so a Hindi label must
  // not open the English one.
  it.each([
    ['en', CALCULATORS.map((slug) => `/${slug}`)],
    ['es', CALCULATORS.map((slug) => `/es/${slug}/`)],
    ['pt', CALCULATORS.map((slug) => `/pt/${slug}/`)],
    ['hi', CALCULATORS.map((slug) => `/hi/${slug}/`)],
  ] as [Language, string[]][])('opens the calculators in the same language as their labels (%s)', async (language, pages) => {
    const links = within(await renderMenu(language)).getAllByRole('link');
    expect(links.slice(0, pages.length).map((link) => link.getAttribute('href'))).toEqual(pages);
  });
});
