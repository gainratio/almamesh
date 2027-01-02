import { describe, it, expect, beforeEach, vi } from 'vitest';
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

  it('shows the example card under the introduction', () => {
    renderHero();
    expect(screen.getByTestId('hero-sample-chart')).toBeTruthy();
  });

  describe('first-time visitor (no local chart)', () => {
    it('routes the CTA to /onboarding', () => {
      renderHero();
      expect(screen.getByTestId('hero-cta').getAttribute('href')).toBe('/onboarding');
    });

    it('labels the CTA "Make my free chart"', () => {
      renderHero();
      expect(screen.getByTestId('hero-cta').textContent).toBe('Make my free chart');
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

  it('says under the button that the code is public, and links to it', () => {
    renderHero();
    const badge = screen.getByTestId('hero-github-badge');
    expect(badge.getAttribute('href')).toBe(GITHUB_URL);
    expect(badge.textContent).toContain('Free, and the code is public');
    // A real inline octocat SVG — no external icon CDN (project zero-egress rule).
    expect(badge.querySelector('svg')).toBeTruthy();
  });
});
