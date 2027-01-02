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
import { SUPPORTED_LANGUAGES, useLanguageStore } from '@almamesh/store';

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

/** Opens an address and waits for the parts of the page that load later, however long they take. */
async function open(path: string): Promise<void> {
  window.history.replaceState({}, '', path);
  render(<BlockedStartup />);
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
    await open(path);
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
    expect(screen.queryByTestId('storage-blocked-notice')).toBeNull();
    expect(screen.getByTestId('update-banner-mounted')).toBeTruthy();
  });

  it.each(['/onboarding', '/dashboard', '/settings/data'])('says what is wrong at %s', async (path) => {
    await open(path);
    const notice = screen.getByTestId('storage-blocked-notice');
    expect(notice.getAttribute('data-reason')).toBe(reason);
    expect(screen.getByTestId('update-banner-mounted')).toBeTruthy();
  });

  it('says what is wrong once the visitor starts a chart', async () => {
    await open('/');
    fireEvent.click(screen.getByTestId('hero-cta'));
    expect(await screen.findByTestId('storage-blocked-notice')).toBeTruthy();
    expect(window.location.pathname).toBe('/onboarding');
  });

  it('opens a legal page at its top when a link at the foot of the home page leads there', async () => {
    await open('/');
    window.scrollTo(0, 500);
    fireEvent.click(screen.getByRole('link', { name: i18n.t('landing:footer.privacy') }));
    await act(() => vi.dynamicImportSettled());
    expect(window.location.pathname).toBe('/privacy');
    expect(window.scrollY).toBe(0);
  });

  it('does not offer to restore a backup that could not be saved', async () => {
    await open('/');
    expect(screen.getByTestId('hero-cta')).toBeTruthy();
    expect(screen.queryByTestId('first-run-restore')).toBeNull();
  });
});

describe('the home page when the saved data cannot be opened', () => {
  it('says so above the page and offers to refresh it', async () => {
    store.persistence = 'unavailable';
    await open('/');
    expect(screen.getByTestId('hero-cta')).toBeTruthy();
    const notice = screen.getByRole('alert');
    expect(notice.textContent).toContain(i18n.t('storage_unavailable.title'));

    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, reload });
    fireEvent.click(within(notice).getByRole('button', { name: 'Refresh Page' }));
    expect(reload).toHaveBeenCalledOnce();
  });
});

describe('someone who saved a chart here before, while the browser blocks storage', () => {
  // This used to be silent: the home page greeted them as a new visitor.
  it.each(SUPPORTED_LANGUAGES)('reads on the home page why AlmaMesh can not open it (%s)', async (language) => {
    store.persistence = 'blocked';
    useLanguageStore.setState({ language });
    await open('/');
    expect(screen.getByTestId('hero-storage-blocked').textContent).toBe(
      i18n.getFixedT(language)('storage_blocked.saved_before'),
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('is told once, by the message above the page, when storage is allowed but the data does not open', async () => {
    store.persistence = 'unavailable';
    await open('/');
    expect(screen.getByTestId('database-unavailable-notice')).toBeTruthy();
    expect(screen.queryByTestId('hero-storage-blocked')).toBeNull();
  });
});

describe('BlockedStartup', () => {
  it('changes the language of the page', async () => {
    await open('/');
    fireEvent.change(screen.getByTestId('landing-language-select'), { target: { value: 'hi' } });
    await waitFor(() => expect(document.documentElement.lang).toBe('hi'));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/[\u0900-\u097F]/);
  });
});
