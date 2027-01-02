/**
 * Settings → Profile, birth date: only a complete, real day is ever saved, and it is the
 * day that was typed.
 *
 * Runs on an Indian clock. A day that goes through UTC on its way to the chart comes out
 * one day early there, and a test on an American or a UTC clock does not notice.
 */
import '../../../i18n/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  type BirthInfoChanged,
  registerRegenerationRunner,
  type StoredChart,
  useChartLibraryStore,
  useProfilesStore,
} from '@almamesh/store';

import { useSettingsStore } from '../../../stores/settings';

vi.mock('@almamesh/store', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@almamesh/store')>()),
  whenChartLibraryCommitted: () => Promise.resolve(),
}));

vi.mock('../../../providers/AlmaMeshRuntimeProvider', () => ({
  useChartEngine: () => ({ engine: {}, error: null }),
}));

/** Like the real one: no rising sign to show while the birth details are incomplete. */
vi.mock('../../../hooks/useLagnaPreview', () => ({
  useLagnaPreview: (_engine: unknown, _error: unknown, birth: unknown) =>
    birth === null
      ? { status: 'idle' }
      : { status: 'ready', lagna: { sign: 'Leo', signDegrees: 2, nakshatra: 'Magha' } },
}));

vi.mock('../../../lib/localChartRead', () => ({
  readLocalPrimaryChart: () => {
    const chart = useChartLibraryStore.getState().getPrimaryChart();
    return Promise.resolve({
      success: true,
      person_name: chart?.person_name,
      chart_id: chart?.chart_id,
      chart_data: { birth_data: chart?.birth_data },
    });
  },
}));

vi.mock('../../../components/shared/LocationSearch', () => ({ LocationSearch: () => null }));

import ProfileSettings from '../ProfileSettings';

const MUMBAI = { city: 'Mumbai', country: 'India', latitude: 19.07, longitude: 72.87, timezone: 'Asia/Kolkata' };

/** A person with a stored chart. `corrected` is a birth time changed by rectification. */
function storePerson(name: string, day: string, corrected = ''): string {
  const id = useProfilesStore.getState().createProfile(name);
  const chart = {
    chart_id: `chart of ${name}`,
    person_name: name,
    profile_id: id,
    is_primary: true,
    birth_data: {
      birth_datetime_local: `${day}T${corrected || '05:45'}:00`,
      ...(corrected ? { birth_time_original: '05:45' } : {}),
      birth_location_details: MUMBAI,
    },
  };
  useChartLibraryStore.setState(({ charts }) => ({
    charts: { ...charts, [chart.chart_id]: chart as unknown as StoredChart },
  }));
  return id;
}

async function openSettings(name: string) {
  const page = render(
    <MemoryRouter>
      <ProfileSettings />
    </MemoryRouter>,
  );
  await screen.findByDisplayValue(name);
  return page;
}

const field = (name: 'Day' | 'Month' | 'Year') => screen.getByLabelText<HTMLInputElement | HTMLSelectElement>(name);
const shownDate = () => [field('Day').value, field('Month').value, field('Year').value].join(' ');

async function typeDate(user: UserEvent, day: string, month: string, year: string): Promise<void> {
  await user.clear(field('Day'));
  if (day) await user.type(field('Day'), day);
  await user.selectOptions(field('Month'), month);
  await user.clear(field('Year'));
  if (year) await user.type(field('Year'), year);
}

describe('ProfileSettings, birth date', () => {
  const saved: BirthInfoChanged[] = [];
  let stopListening: () => void = () => undefined;

  beforeEach(() => {
    vi.stubEnv('TZ', 'Asia/Kolkata');
    expect(new Date(2000, 0, 1).getTimezoneOffset()).toBe(-330);
    saved.length = 0;
    stopListening = registerRegenerationRunner((birth) => {
      saved.push(birth);
      return Promise.resolve();
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    stopListening();
    useProfilesStore.getState().clearAll();
    useChartLibraryStore.getState().clearAll();
    useSettingsStore.getState().clearPendingChanges();
  });

  it.each([
    ['31', 'April', '1990', 'April 1990 has 30 days.'],
    ['5', 'November', '90', 'Write the year with four digits.'],
    ['', 'March', '1972', 'Still to fill in: day.'],
    ['', '', '', 'Still to fill in: month, day, and year.'],
  ])('"%s %s %s" is not saved, and one sentence says why: %s', async (day, month, year, sentence) => {
    storePerson('Asha Example', '1972-03-10');
    const before = structuredClone(useChartLibraryStore.getState().charts);
    await openSettings('Asha Example');
    expect(shownDate()).toBe('10 3 1972');

    const user = userEvent.setup();
    await typeDate(user, day, month, year);
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(screen.getByRole('alert').textContent).toBe(sentence);
    expect(screen.queryByRole('button', { name: 'Confirm & Regenerate' })).toBeNull();
    expect(saved).toEqual([]);
    expect(useChartLibraryStore.getState().charts).toEqual(before);
  });

  it.each(['typed', 'pasted'])('does not save 12 February when "1/2/1990" is %s into the day box', async (how) => {
    storePerson('Asha Example', '1972-03-10');
    await openSettings('Asha Example');
    const user = userEvent.setup();
    await typeDate(user, '', 'February', '1990');
    await user.click(field('Day'));
    await (how === 'typed' ? user.keyboard('1/2/1990') : user.paste('1/2/1990'));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(screen.queryByRole('button', { name: 'Confirm & Regenerate' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toBe('Write the day with one or two digits.');
  });

  it('saves 5/1/1990, typed without zeros, as 5 January and not the day before', async () => {
    storePerson('Asha Example', '1972-03-10');
    await openSettings('Asha Example');
    const user = userEvent.setup();
    await typeDate(user, '5', 'January', '1990');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    await user.click(await screen.findByRole('button', { name: 'Confirm & Regenerate' }));
    await screen.findByText('Chart Updated!');
    expect(saved.map(({ birth }) => birth.date)).toEqual(['1990-01-05']);
  });

  it('forgets the sentence once the date is right again', async () => {
    storePerson('Asha Example', '1972-03-10');
    await openSettings('Asha Example');
    const user = userEvent.setup();
    await typeDate(user, '31', 'April', '1990');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    await typeDate(user, '30', 'April', '1990');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('puts the saved date back on Cancel', async () => {
    storePerson('Asha Example', '1972-03-10');
    await openSettings('Asha Example');
    const user = userEvent.setup();
    await typeDate(user, '5', 'November', '');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(shownDate()).toBe('10 3 1972');
  });

  it('says what is missing when a corrected birth time is in use too', async () => {
    storePerson('Asha Example', '1972-03-10', '05:50');
    await openSettings('Asha Example');
    const user = userEvent.setup();
    await user.clear(field('Year'));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(screen.getByRole('alert').textContent).toBe('Still to fill in: year.');
  });

  it("never shows one person's unsaved date in the next person's form", async () => {
    const asha = storePerson('Asha Example', '1972-03-10');
    const bruno = storePerson('Bruno Example', '1990-11-05');
    useProfilesStore.getState().setActiveProfile(bruno);
    const page = await openSettings('Bruno Example');
    await typeDate(userEvent.setup(), '4', 'July', '1985');
    page.unmount();

    useProfilesStore.getState().setActiveProfile(asha);
    await openSettings('Asha Example');
    expect(shownDate()).toBe('10 3 1972');
  });
});
