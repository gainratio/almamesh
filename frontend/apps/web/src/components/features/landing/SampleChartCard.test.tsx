import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useLanguageStore, type Language } from '@almamesh/store';

import i18n from '../../../i18n/config';
import { DEMO_CHART } from '../../../lib/demoChart';
import { SampleChartCard } from './SampleChartCard';

const PLANETS = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'] as const;

interface CardText {
  /** Rising sign, Moon sign, birth star, Sun sign. */
  readonly signs: readonly string[];
  /** What the drawing prints for the lagna, then for each of `PLANETS`. */
  readonly letters: readonly string[];
  readonly mahadasha: string;
  readonly mahadashaDates: string;
}

/** Typed by hand, so that a wrong translation cannot agree with itself. */
const CARD: Record<Language, CardText> = {
  en: {
    signs: ['Aries', 'Sagittarius', 'Purva Ashadha', 'Aquarius'],
    letters: ['La', 'Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'],
    mahadasha: 'Jupiter mahadasha',
    mahadashaDates: 'Apr 2023 – Apr 2039',
  },
  es: {
    signs: ['Aries', 'Sagitario', 'Purva Ashadha', 'Acuario'],
    letters: ['La', 'So', 'Lu', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'],
    mahadasha: 'Mahadasha de Júpiter',
    mahadashaDates: 'abr 2023 – abr 2039',
  },
  pt: {
    signs: ['Áries', 'Sagitário', 'Purva Ashadha', 'Aquário'],
    letters: ['La', 'So', 'Lu', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'],
    mahadasha: 'Mahadasha de Júpiter',
    mahadashaDates: 'abr. de 2023 – abr. de 2039',
  },
  hi: {
    signs: ['मेष', 'धनु', 'पूर्वाषाढ़ा', 'कुंभ'],
    letters: ['ल', 'सू', 'चं', 'मं', 'बु', 'गु', 'शु', 'श', 'रा', 'के'],
    mahadasha: 'बृहस्पति महादशा',
    mahadashaDates: 'अप्रैल 2023 – अप्रैल 2039',
  },
};

async function renderCard(language: Language = 'en'): Promise<HTMLElement> {
  useLanguageStore.setState({ language });
  await i18n.changeLanguage(language);
  render(<SampleChartCard />);
  return screen.getByTestId('hero-sample-chart');
}

const textsOf = (card: HTMLElement, selector: string): (string | null)[] =>
  [...card.querySelectorAll(selector)].map((element) => element.textContent);

describe('SampleChartCard', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is checked against the signs and birth star of the example chart', () => {
    const { lagna, planets } = DEMO_CHART;
    expect(CARD.en.signs).toEqual([lagna.sign, planets.moon.sign, planets.moon.nakshatra, planets.sun.sign]);
  });

  describe.each(Object.entries(CARD) as [Language, CardText][])('in %s', (language, expected) => {
    it('names the signs and the birth star', async () => {
      expect(textsOf(await renderCard(language), 'dd')).toEqual(expected.signs);
    });

    it('prints the lagna and the planets the way a kundli in that language does', async () => {
      const card = await renderCard(language);
      const [lagna, ...planets] = expected.letters;
      expect(textsOf(card, 'svg text')).toContain(lagna);
      for (const [at, planet] of PLANETS.entries()) {
        const printed = card.querySelector(`[data-planet="${planet}"]`)?.textContent;
        expect(printed?.split(' ')[0]).toBe(planets[at]);
      }
    });

    it('names the period and its months', async () => {
      const { textContent } = await renderCard(language);
      expect(textContent).toContain(expected.mahadasha);
      expect(textContent).toContain(expected.mahadashaDates);
    });

    it('says why a sign may differ from a magazine horoscope', async () => {
      const { textContent } = await renderCard(language);
      expect(textContent).toContain(i18n.t('common:sign_note'));
    });
  });

  it('leaves no English on the Hindi card', async () => {
    expect((await renderCard('hi')).textContent).not.toMatch(/[A-Za-z]/);
  });

  // It was hidden from them, so they heard nothing between the button and the next section.
  it('can be read by a screen reader', async () => {
    await renderCard();
    expect(screen.getByRole('img', { name: /North Indian/ })).toBeTruthy();
  });

  // "The period you are in now" has to be true on the day of the visit.
  it.each([
    ['2027-01-01', 'Saturn antardasha', 'Jun 2025 – Dec 2027'],
    ['2028-06-01', 'Mercury antardasha', 'Dec 2027 – Mar 2030'],
  ])('on %s it shows the %s inside the main period', async (today, antardasha, dates) => {
    vi.useFakeTimers({ now: new Date(today), toFake: ['Date'] });
    const { textContent } = await renderCard();
    expect(textContent).toContain(antardasha);
    expect(textContent).toContain(dates);
  });
});
