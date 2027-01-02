import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useChartLibraryStore, useLanguageStore } from '@almamesh/store';

import i18n from '../i18n/config';

// Prewarm hook reads the engine context; stub it so the landing renders without
// a real provider and we can assert the CTA wiring in isolation.
vi.mock('../providers/chartEngineContext', () => ({
  useChartEngine: () => ({ startBootstrap: () => {} }),
  useOptionalChartEngine: () => null,
}));

// The force-field is WebGL (no support in happy-dom) — stub the lazy module so
// the page renders. The hero's OWN test covers the force-field wiring.
vi.mock('../components/forcefield', () => ({
  ForceFieldExperience: () => <div data-testid="forcefield-stub" />,
}));

import { GITHUB_URL } from '../components/features/landing';
import Landing from './Landing';

const setHasChart = (hasChart: boolean) =>
  useChartLibraryStore.setState({
    charts: hasChart
      ? ({ saved: { chart_id: 'saved', person_name: 'Saved', is_primary: true } } as never)
      : {},
  });

function renderLanding(variant: 'home' | 'welcome' = 'welcome') {
  return render(
    <MemoryRouter>
      <Landing variant={variant} />
    </MemoryRouter>,
  );
}

describe('Landing', () => {
  beforeEach(async () => {
    useLanguageStore.setState({ language: 'en' });
    await i18n.changeLanguage('en');
    setHasChart(false);
  });

  it('links How we test from the footer, not the hero', () => {
    renderLanding('home');
    const links = screen.getAllByRole('link', { name: 'How we test' });
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/how-we-test']);
    expect(links[0]?.closest('footer')).not.toBeNull();
  });

  it('links the primary hero CTA to /onboarding', () => {
    renderLanding();
    const cta = screen.getByTestId('hero-cta');
    expect(cta.getAttribute('href')).toBe('/onboarding');
  });

  it('renders the nav CTA linking to /onboarding', () => {
    renderLanding();
    const navCta = screen.getByTestId('landing-nav-cta');
    expect(navCta.getAttribute('href')).toBe('/onboarding');
  });

  it('surfaces the open-source GitHub link in the nav on all breakpoints', () => {
    renderLanding();
    const gh = screen.getByTestId('landing-nav-github');
    expect(gh.getAttribute('href')).toBe(GITHUB_URL);
    // Regression guard: the old treatment hid it below the `sm` breakpoint.
    expect(gh.className).not.toContain('hidden');
  });

  it('routes the primary CTAs to /dashboard for a returning visitor with a saved chart', () => {
    setHasChart(true);
    renderLanding();
    expect(screen.getByTestId('hero-cta').getAttribute('href')).toBe('/dashboard');
    expect(screen.getByTestId('landing-nav-cta').getAttribute('href')).toBe('/dashboard');
    expect(screen.getByTestId('final-cta').getAttribute('href')).toBe('/dashboard');
  });

  it('renders a footer with a link to the privacy policy and non-English SEO clusters', () => {
    renderLanding();
    const footer = screen.getByRole('contentinfo');
    const privacy = within(footer).getByRole('link', { name: /Privacy Policy/i });
    expect(privacy.getAttribute('href')).toBe('/privacy');
    expect(within(footer).getByRole('link', { name: /हिन्दी कुंडली/ }).getAttribute('href')).toBe('/hi/free-kundli/');
    expect(within(footer).getByRole('link', { name: /Carta Astral Gratis/ }).getAttribute('href')).toBe('/es/birth-chart/');
    expect(within(footer).getByRole('link', { name: /Mapa Astral Grátis/ }).getAttribute('href')).toBe('/pt/birth-chart/');
  });

  const sectionTitles = () =>
    within(screen.getByRole('main'))
      .getAllByRole('heading', { level: 2 })
      .map((heading) => ({ id: heading.id, text: heading.textContent }));

  it('renders every content section in order under <main>', () => {
    renderLanding();
    expect(sectionTitles().map(({ id }) => id)).toEqual([
      'what-title',
      'features-title',
      'why-title',
      'how-title',
      'who-title',
      'where-title',
      'founder-title',
      'trust-title',
      'finalcta-title',
    ]);
  });

  it.each(['es', 'pt', 'hi'] as const)('leaves no English section label on the page in %s', async (language) => {
    const { unmount } = renderLanding();
    const english = sectionTitles().map(({ text }) => text);
    unmount();
    await i18n.changeLanguage(language);
    renderLanding();
    for (const { text } of sectionTitles()) expect(english).not.toContain(text);
    // These small labels above the titles used to be hard-coded English.
    expect(screen.getByRole('main').textContent).not.toMatch(
      /The chart|The flow|The engine|Who it's for|Where|When|A note from/,
    );
  });

  describe('the way from the home page to the long page', () => {
    it.each([
      ['en', 'More about AlmaMesh: how it works, how it is checked, and why it exists'],
      ['es', 'Más sobre AlmaMesh: cómo funciona, cómo se comprueba y por qué existe'],
      ['pt', 'Mais sobre o AlmaMesh: como funciona, como é conferido e por que existe'],
      ['hi', 'AlmaMesh के बारे में और जानें: यह कैसे काम करता है, इसकी जाँच कैसे होती है और इसे क्यों बनाया गया'],
    ])('is a link under the example chart in %s', async (language, words) => {
      await i18n.changeLanguage(language);
      renderLanding('home');
      const main = screen.getByRole('main');
      const link = within(main).getByRole('link', { name: words });

      expect(link.getAttribute('href')).toBe('/welcome#what-title');
      expect(screen.getByTestId('hero-sample-chart').compareDocumentPosition(link)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    });

    it('points at "What you get", which can take the keyboard focus', () => {
      renderLanding('welcome');
      const title = document.getElementById('what-title');
      expect(title?.textContent).toBe('What you get');
      expect(title?.getAttribute('tabindex')).toBe('-1');
    });

    it('is left out on the long page itself', () => {
      renderLanding('welcome');
      expect(within(screen.getByRole('main')).queryByRole('link', { name: /^More about AlmaMesh/ })).toBeNull();
    });
  });

  it('keeps the home variant focused on the brand hero instead of duplicating the explainer', () => {
    renderLanding('home');
    const main = screen.getByRole('main');
    expect(within(main).getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(within(main).queryAllByRole('heading', { level: 2 })).toHaveLength(0);
  });
});
