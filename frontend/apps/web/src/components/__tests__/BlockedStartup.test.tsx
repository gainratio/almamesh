/**
 * The tree main.tsx renders while the browser refuses storage.
 *
 * Reading about AlmaMesh needs no storage, so a visitor whose browser blocks
 * storage can still read every public page. The block screen used to replace
 * the whole site, and that visitor never saw what AlmaMesh is. It now waits
 * for an address that needs a chart.
 *
 * CI hang (run 37362447831, 2026-10-05): the blocked startup rendered only the
 * block screen, so <App> and its UpdateBanner never mounted, no service worker
 * was registered, and a gate awaiting navigator.serviceWorker.ready in Linux
 * WebKit (which refuses OPFS) waited for 74 minutes. A visitor whose storage is
 * blocked must still register the service worker, so it can be offered the
 * update that fixes whatever stranded them.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useLanguageStore } from '@almamesh/store';

/** The two ways storage fails at startup, each with what a chart page then says. */
const FAILURES = [
  { persistence: 'blocked', reason: 'storage-blocked' },
  { persistence: 'unavailable', reason: 'database-unavailable' },
] as const;

const store = vi.hoisted(() => ({ persistence: 'blocked' as 'blocked' | 'unavailable' }));
vi.mock('@almamesh/store', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@almamesh/store')>()),
  portableStatePersistence: () => store.persistence,
}));
vi.mock('../UpdateBanner', () => ({
  UpdateBanner: () => <div data-testid="update-banner-mounted" />,
}));
// The force-field is WebGL (no support in happy-dom).
vi.mock('../forcefield', () => ({ ForceFieldExperience: () => null }));

import i18n from '../../i18n/config';
import { PUBLIC_ROUTE_PATHS } from '../../seo/routeHead';
import { BlockedStartup } from '../BlockedStartup';

function renderAt(path: string): void {
  window.history.replaceState({}, '', path);
  render(<BlockedStartup />);
}

/** Every lazy part of the page has loaded, so "it is not there" means something. */
async function settle(): Promise<void> {
  await act(() => vi.dynamicImportSettled());
}

beforeEach(() => useLanguageStore.setState({ language: 'en' }));
afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState({}, '', '/');
});

describe.each(FAILURES)('BlockedStartup while storage is $persistence', ({ persistence, reason }) => {
  beforeEach(() => { store.persistence = persistence; });

  it.each(PUBLIC_ROUTE_PATHS)('shows the page at %s', async (path) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    expect(screen.queryByTestId('storage-blocked-notice')).toBeNull();
    expect(screen.getByTestId('update-banner-mounted')).toBeTruthy();
  });

  it.each(['/onboarding', '/dashboard', '/settings/data'])('says what is wrong at %s', async (path) => {
    renderAt(path);
    const notice = await screen.findByTestId('storage-blocked-notice');
    expect(notice.getAttribute('data-reason')).toBe(reason);
    expect(screen.getByTestId('update-banner-mounted')).toBeTruthy();
  });

  it('says what is wrong once the visitor starts a chart', async () => {
    renderAt('/');
    fireEvent.click(await screen.findByTestId('hero-cta'));
    expect(await screen.findByTestId('storage-blocked-notice')).toBeTruthy();
    expect(window.location.pathname).toBe('/onboarding');
  });

  it('does not offer to restore a backup that could not be saved', async () => {
    renderAt('/');
    await screen.findByTestId('hero-cta');
    await settle();
    expect(screen.queryByTestId('first-run-restore')).toBeNull();
  });
});

describe('the home page when the saved data cannot be opened', () => {
  it('says so above the page and offers to refresh it', async () => {
    store.persistence = 'unavailable';
    renderAt('/');
    expect(await screen.findByTestId('hero-cta')).toBeTruthy();
    const notice = screen.getByRole('alert');
    expect(notice.textContent).toContain(i18n.t('storage_unavailable.title'));

    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, reload });
    fireEvent.click(within(notice).getByRole('button', { name: 'Refresh Page' }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it('says nothing about saved data while the browser blocks storage', async () => {
    store.persistence = 'blocked';
    renderAt('/');
    expect(await screen.findByTestId('hero-cta')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('BlockedStartup', () => {
  it('changes the language of the page', async () => {
    renderAt('/');
    fireEvent.change(await screen.findByTestId('landing-language-select'), { target: { value: 'hi' } });
    await waitFor(() => expect(document.documentElement.lang).toBe('hi'));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/[\u0900-\u097F]/);
  });
});
