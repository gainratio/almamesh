/**
 * The setup form makes a person's first chart. For someone who has one it would
 * put a new chart in its place without asking. So nobody who has a chart may
 * land on it, whichever way they come: the button on the home page or on a
 * calculator page, an old link, or Back.
 */
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useChartLibraryStore, useProfilesStore } from '@almamesh/store';

import './i18n/config';

vi.mock('./providers/chartEngineContext', () => ({
  useChartEngine: () => ({ startBootstrap: () => {} }),
  useOptionalChartEngine: () => null,
}));
// These tests are about which page opens, so both pages are markers.
vi.mock('./pages/Onboarding', () => ({ default: () => <div data-testid="setup-form" /> }));
vi.mock('./pages/Dashboard', () => ({ default: () => <div data-testid="saved-chart" /> }));
vi.mock('./components/features/layout/AppLayout', () => ({
  AppLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('./components/UpdateBanner', () => ({ UpdateBanner: () => null }));
vi.mock('./hooks/useChatScopeSync', () => ({ useChatScopeSync: () => {} }));
vi.mock('./hooks/useLanguageSync', () => ({ useLanguageSync: () => {} }));
vi.mock('./hooks/useRegenerationSubscription', () => ({ useRegenerationSubscription: () => {} }));
vi.mock('./hooks/useChartReanchor', () => ({ useChartReanchor: () => {} }));

import App from './App';

function addPerson(name: string): string {
  const people = useProfilesStore.getState();
  const id = people.createProfile(name);
  people.setActiveProfile(id);
  return id;
}

function saveChartFor(profileId: string): void {
  useChartLibraryStore.getState().saveChart({
    chart_id: `chart-${profileId}`,
    person_name: 'Saved',
    is_primary: true,
    profile_id: profileId,
  } as never);
}

function open(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useProfilesStore.getState().clearAll();
  useChartLibraryStore.getState().clearAll();
});

describe('the setup form (/onboarding)', () => {
  it('opens for a first visitor', async () => {
    open('/onboarding');
    expect(await screen.findByTestId('setup-form')).toBeTruthy();
  });

  it('gives way to the saved chart of someone who has one', async () => {
    saveChartFor(addPerson('Asha'));
    open('/onboarding');
    expect(await screen.findByTestId('saved-chart')).toBeTruthy();
    expect(screen.queryByTestId('setup-form')).toBeNull();
  });

  it('opens for a person who was just added beside someone with a chart', async () => {
    saveChartFor(addPerson('Asha'));
    addPerson('Ravi');
    open('/onboarding');
    expect(await screen.findByTestId('setup-form')).toBeTruthy();
  });

  it('opens for the person its link names, when they have no chart', async () => {
    const ravi = addPerson('Ravi');
    saveChartFor(addPerson('Asha'));
    open(`/onboarding?person=${ravi}`);
    expect(await screen.findByTestId('setup-form')).toBeTruthy();
  });

  it('does not open from an old link to a person who has a chart by now', async () => {
    const asha = addPerson('Asha');
    saveChartFor(asha);
    addPerson('Ravi');
    open(`/onboarding?person=${asha}`);
    expect(await screen.findByTestId('saved-chart')).toBeTruthy();
  });

  it('does not open from an old link to a person who is gone, for someone who has a chart', async () => {
    saveChartFor(addPerson('Asha'));
    open('/onboarding?person=deleted');
    expect(await screen.findByTestId('saved-chart')).toBeTruthy();
  });

  it('stays open when it saves the chart, so it can go on to its own next step', async () => {
    const asha = addPerson('Asha');
    open('/onboarding');
    await screen.findByTestId('setup-form');
    act(() => saveChartFor(asha));
    expect(screen.getByTestId('setup-form')).toBeTruthy();
    expect(screen.queryByTestId('saved-chart')).toBeNull();
  });
});
