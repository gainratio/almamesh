/**
 * ProfileSettings — the birth date is typed and shown the same way as in setup:
 * in the order this person writes dates, with the month as a word underneath.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useLanguageStore } from '@almamesh/store';

import '../../../i18n/config';
import { useSettingsStore } from '../../../stores/settings';

vi.mock('../../../providers/AlmaMeshRuntimeProvider', () => ({
  useChartEngine: () => ({ engine: null, error: null }),
}));

vi.mock('../../../hooks/useLagnaPreview', () => ({ useLagnaPreview: () => ({ status: 'idle' }) }));

vi.mock('../../../lib/localChartRead', () => ({
  readLocalPrimaryChart: () =>
    Promise.resolve({
      success: true,
      person_name: 'Asha Example',
      chart_id: 'chart-1',
      chart_data: {
        birth_data: {
          birth_datetime_local: '1972-03-10T05:45:00',
          birth_location_details: { latitude: 19.07, longitude: 72.87, timezone: 'Asia/Kolkata' },
        },
      },
    }),
}));

vi.mock('../../../components/shared/LocationSearch', () => ({ LocationSearch: () => null }));

import ProfileSettings from '../ProfileSettings';

describe('ProfileSettings — birth date', () => {
  afterEach(() => {
    useSettingsStore.getState().clearPendingChanges();
    useLanguageStore.setState({ language: 'en' });
  });

  it('shows the stored date in words and takes a new one day first in Spanish', async () => {
    useLanguageStore.setState({ language: 'es' });
    render(
      <MemoryRouter>
        <ProfileSettings />
      </MemoryRouter>,
    );
    expect((await screen.findByTestId('birth-date-in-words')).textContent).toBe('10 de marzo de 1972');

    const user = userEvent.setup();
    await user.click(screen.getAllByRole('spinbutton')[0]);
    await user.keyboard('05/11/1990');

    expect(screen.getByTestId('birth-date-in-words').textContent).toBe('5 de noviembre de 1990');
    expect(useSettingsStore.getState().pendingChanges.birth_date).toBe('1990-11-05');
  });
});
