/**
 * The way home from a legal page. "Back" leaves the site for a reader who came from
 * a search, so every page also links the home page by name, above and below its text.
 */
import type { ComponentType } from 'react';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { AppShellProvider } from '../../components/features/layout/appShellContext';
import i18n from '../../i18n/config';
import DataDeletion from './DataDeletion';
import HowWeTest from './HowWeTest';
import PrivacyPolicy from './PrivacyPolicy';
import TermsOfService from './TermsOfService';

const PAGES: ReadonlyArray<readonly [string, ComponentType]> = [
  ['the privacy policy', PrivacyPolicy],
  ['the terms', TermsOfService],
  ['data deletion', DataDeletion],
  ['how we test', HowWeTest],
];

describe.each([
  ['en', 'Home'],
  ['es', 'Inicio'],
  ['pt', 'Início'],
  ['hi', 'होम'],
])('the way home in %s', (language, home) => {
  beforeAll(() => i18n.changeLanguage(language));
  afterAll(() => i18n.changeLanguage('en'));

  describe.each([
    ['inside the app', true],
    ['on its own', false],
  ])('%s', (_, inShell) => {
    it.each(PAGES)('%s links home above and below its text', (_name, Page) => {
      render(<AppShellProvider value={inShell}><Page /></AppShellProvider>, { wrapper: MemoryRouter });

      const [above, below, ...others] = screen.getAllByRole('link', { name: home });
      const title = screen.getByRole('heading', { level: 1 });

      expect(above.getAttribute('href')).toBe('/');
      expect(above.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(below.getAttribute('href')).toBe('/');
      expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: home })).toBe(below);
      expect(others).toEqual([]);
    });
  });
});
