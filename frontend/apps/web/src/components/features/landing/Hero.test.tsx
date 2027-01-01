import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useChartLibraryStore, useLanguageStore } from '@almamesh/store';

import i18n from '../../../i18n/config';

vi.mock('../../../providers/chartEngineContext', () => ({
  useChartEngine: () => ({ startBootstrap: () => {} }),
  useOptionalChartEngine: () => null,
}));

// happy-dom has no WebGL; stub the lazy force-field scene.
vi.mock('../../forcefield', () => ({
  ForceFieldExperience: () => <div data-testid="forcefield-stub" />,
}));

import { GITHUB_URL } from './LandingFooter';
import { Hero } from './Hero';

const setHasChart = (hasChart: boolean) =>
  useChartLibraryStore.setState({
    charts: hasChart
      ? ({ saved: { chart_id: 'saved', person_name: 'Saved', is_primary: true } } as never)
      : {},
  });

function renderHero() {
  return render(
    <MemoryRouter>
      <Hero />
    </MemoryRouter>,
  );
}

describe('Hero', () => {
  beforeEach(async () => {
    useLanguageStore.setState({ language: 'en' });
    await i18n.changeLanguage('en');
    setHasChart(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('says in the headline what you get, and that it is free', () => {
    renderHero();
    const headline = screen.getByRole('heading', { level: 1 }).textContent;
    expect(headline).toMatch(/Vedic birth chart/i);
    expect(headline).toMatch(/free/i);
  });

  it('says what to enter, what you will see, and that there is no sign-up', () => {
    renderHero();
    const intro = screen.getByText(/when and where you were born/i).textContent;
    for (const promise of [/kundli/i, /nakshatra/i, /dasha.*you are in now/i, /no sign-up/i]) {
      expect(intro).toMatch(promise);
    }
  });

  it('draws the sample kundli with every planet', () => {
    renderHero();
    const sample = screen.getByTestId('hero-sample-chart');
    expect(sample.querySelectorAll('[data-planet]')).toHaveLength(9);
  });

  // "The period you are in now" has to be true on the day of the visit.
  it.each([
    ['2027-01-01', 'Saturn antardasha', 'Jun 2025 – Dec 2027'],
    ['2028-06-01', 'Mercury antardasha', 'Dec 2027 – Mar 2030'],
  ])('on %s it shows the main period and the %s inside it', (today, antardasha, dates) => {
    vi.useFakeTimers({ now: new Date(today), toFake: ['Date'] });
    renderHero();
    const card = screen.getByTestId('hero-sample-chart').textContent;
    expect(card).toContain('Jupiter mahadasha');
    expect(card).toContain('Apr 2023 – Apr 2039');
    expect(card).toContain(antardasha);
    expect(card).toContain(dates);
  });

  // The whole card used to be hard-coded English, whatever the language.
  it('shows the sample card in the language the visitor picked', async () => {
    await i18n.changeLanguage('hi');
    renderHero();
    const card = screen.getByTestId('hero-sample-chart').textContent;
    expect(card).toContain('महादशा');
    // No Latin words: only the chart's own two-letter planet labels ("La", "Ma").
    expect(card).not.toMatch(/[A-Za-z]{5}/);
  });

  describe('first-time visitor (no local chart)', () => {
    it('routes the CTA to /onboarding', () => {
      renderHero();
      expect(screen.getByTestId('hero-cta').getAttribute('href')).toBe('/onboarding');
    });

    it('labels the CTA "Generate my chart — free"', () => {
      renderHero();
      expect(screen.getByTestId('hero-cta').textContent).toContain('Generate my chart — free');
    });

    // A person moving to a new phone must be able to restore BEFORE making a chart.
    it('offers "Restore from a backup" next to the CTA', async () => {
      renderHero();
      expect(
        await screen.findByRole('button', { name: 'Restore from a backup' }, { timeout: 5_000 }),
      ).toBeTruthy();
    });

    // At 390x664 the two-line hint pushed the restore button below the fold.
    it('keeps the restore entry to one short line under the CTA', async () => {
      renderHero();
      await screen.findByRole('button', { name: 'Restore from a backup' }, { timeout: 5_000 });
      expect(screen.getByText('Moving to a new phone?')).toBeTruthy();
      expect(screen.queryByText(/instead of starting over/)).toBeNull();
    });
  });

  describe('returning visitor (a chart already exists locally)', () => {
    beforeEach(() => {
      setHasChart(true);
    });

    it('routes the CTA straight to /dashboard', () => {
      renderHero();
      expect(screen.getByTestId('hero-cta').getAttribute('href')).toBe('/dashboard');
    });

    it('labels the CTA "Open my chart"', () => {
      renderHero();
      expect(screen.getByTestId('hero-cta').textContent).toContain('Open my chart');
    });

    it('does not offer a first-run restore (Settings → Data owns restore once data exists)', () => {
      renderHero();
      expect(screen.queryByTestId('first-run-restore')).toBeNull();
    });
  });

  it('surfaces a prominent "free & open source" GitHub badge pointing at the repo', () => {
    renderHero();
    const badge = screen.getByTestId('hero-github-badge');
    expect(badge.getAttribute('href')).toBe(GITHUB_URL);
    expect(badge.textContent).toContain('Free & open source on GitHub');
    // A real inline octocat SVG — no external icon CDN (project zero-egress rule).
    expect(badge.querySelector('svg')).toBeTruthy();
  });
});
