import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useLanguageStore, type Language } from '@almamesh/store';

import i18n from '../../../i18n/config';
import { FounderNote } from './FounderNote';

/** A signed letter, word for word. Only the person who signed it may change it. */
const LETTER = [
  "I've been drawn to Vedic astrology for a long time. I don't think it's an exact science, and I won't pretend it is. But I kept noticing matches that were too interesting to ignore.",
  'I also believe these traditions, astrology and yoga and the rest, were handed down for everyone. They were a gift. Selling them by subscription gets that backwards.',
  "So AlmaMesh is an experiment. If you calculate the chart carefully, from the real sky, can it do better than a coin flip? So far, no. I tested it against the dates of real life events, and it did no better than chance. I'm publishing that, and I'll keep testing.",
  "That's also why it's free and runs on your own device. You can check the math yourself.",
  '— Harish',
];

/** The result of the test, which has to be just as plain in every language. */
const NO_BETTER_THAN_CHANCE: Record<Language, string> = {
  en: 'So far, no. I tested it against the dates of real life events, and it did no better than chance.',
  es: 'Hasta ahora, no. La probé con las fechas de hechos de la vida real, y no acertó más que el azar.',
  pt: 'Até agora, não. Testei com as datas de eventos da vida real, e ele não acertou mais do que o acaso.',
  hi: 'अब तक तो नहीं। मैंने इसे असली ज़िंदगी की घटनाओं की तारीख़ों पर परखा, और यह तुक्के से बेहतर नहीं निकला।',
};

/** The letter's paragraphs, without the section number above its title. */
async function readLetter(language: Language): Promise<(string | null)[]> {
  useLanguageStore.setState({ language });
  await i18n.changeLanguage(language);
  render(<FounderNote />);
  const [, ...paragraphs] = screen.getByRole('region').querySelectorAll('p');
  return paragraphs.map((paragraph) => paragraph.textContent);
}

describe('FounderNote', () => {
  it('prints the signed letter character for character', async () => {
    expect(await readLetter('en')).toEqual(LETTER);
    expect(screen.getByRole('heading').textContent).toBe('Why I built this');
  });

  it.each(Object.entries(NO_BETTER_THAN_CHANCE) as [Language, string][])(
    'tells the whole letter, and its result, in %s',
    async (language, result) => {
      const letter = await readLetter(language);
      expect(letter).toHaveLength(LETTER.length);
      expect(letter.at(-1)).toBe('— Harish');
      expect(letter[2]).toContain(result);
    },
  );
});
