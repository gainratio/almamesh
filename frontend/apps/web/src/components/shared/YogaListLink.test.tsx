import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import i18n from '../../i18n/config';
import { GITHUB_URL } from '../features/landing/LandingFooter';
import { YogaListLink } from './YogaListLink';

const REPO = resolve(__dirname, '../../../../../..');

describe('YogaListLink', () => {
  afterEach(async () => {
    cleanup();
    await i18n.changeLanguage('en');
  });

  it('leads someone who misses a yoga to the page that lists all of them', () => {
    render(<YogaListLink />);
    expect(screen.getByTestId('yoga-list-link').textContent).toBe(
      "Looking for a yoga that isn't here? See the full list of what AlmaMesh checks, and what it doesn't.",
    );
    const [address, page] = (screen.getByRole('link').getAttribute('href') ?? '').split('/blob/main/');
    expect(address).toBe(GITHUB_URL);
    expect(existsSync(resolve(REPO, page))).toBe(true);
  });

  it.each([
    ['es', 'en inglés'],
    ['pt', 'em inglês'],
    ['hi', 'अंग्रेज़ी में'],
  ])('says in %s that the page is in English', async (language, inEnglish) => {
    await i18n.changeLanguage(language);
    render(<YogaListLink />);
    expect(screen.getByRole('link').textContent).toContain(inEnglish);
  });
});
