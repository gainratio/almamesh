/** Setup, birth date and time: what is in the boxes is what counts, and the time step repeats the date in words. */
import '../../i18n/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useOnboardingStore, type DateFields } from '@almamesh/store';

vi.mock('../../providers/AlmaMeshRuntimeProvider', () => ({
  useChartEngine: () => ({ engine: null, error: null, startBootstrap: () => undefined }),
}));

import OnboardingPage from '../Onboarding';

const MUMBAI = { city: 'Mumbai', state: 'Maharashtra', country: 'India', timezone: 'Asia/Kolkata' };

const DATE_STEP = 2;
const TIME_STEP = 4;

function atStep(step: number, birthDate?: DateFields) {
  const setup = useOnboardingStore.getState();
  setup.reset();
  setup.setName('Asha Example');
  if (birthDate) setup.setBirthDate(birthDate);
  setup.setLocation({ ...MUMBAI, latitude: 19.07, longitude: 72.87 });
  setup.goToStep(step);
  render(
    <MemoryRouter initialEntries={['/onboarding']}>
      <OnboardingPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

const continueButton = () => screen.getByTestId<HTMLButtonElement>('next-button');

describe('Onboarding, birth date', () => {
  beforeEach(() => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-IN');
  });

  it('turns Continue off again when a good date is emptied, half typed or made impossible', async () => {
    const user = atStep(DATE_STEP);
    expect(continueButton().disabled).toBe(true);
    await user.type(screen.getByLabelText('Day'), '10');
    await user.selectOptions(screen.getByLabelText('Month'), 'March');
    await user.type(screen.getByLabelText('Year'), '1972');
    expect(continueButton().disabled).toBe(false);

    await user.clear(screen.getByLabelText('Year'));
    expect(continueButton().disabled).toBe(true);
    await user.type(screen.getByLabelText('Year'), '90');
    expect(continueButton().disabled).toBe(true);
    await user.type(screen.getByLabelText('Year'), '{Backspace}{Backspace}1972');
    expect(continueButton().disabled).toBe(false);

    await user.clear(screen.getByLabelText('Day'));
    await user.type(screen.getByLabelText('Day'), '32');
    expect(continueButton().disabled).toBe(true);
    expect(useOnboardingStore.getState().getFormattedBirthData()).toBeNull();
  });

  it('repeats the date in words on the time step, as it stands in the fields', async () => {
    const user = atStep(DATE_STEP);
    await user.type(screen.getByLabelText('Day'), '5');
    await user.selectOptions(screen.getByLabelText('Month'), 'November');
    await user.type(screen.getByLabelText('Year'), '1990');
    await user.click(continueButton());
    await user.click(continueButton());
    expect(screen.getByTestId('birth-summary').textContent).toContain('5 November 1990');
    expect(screen.getByTestId('birth-summary').textContent).toContain('Mumbai, Maharashtra, India');

    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await user.selectOptions(screen.getByLabelText('Month'), 'May');
    await user.click(continueButton());
    await user.click(continueButton());
    expect(screen.getByTestId('birth-summary').textContent).toContain('5 May 1990');
  });
});

describe('Onboarding, birth time', () => {
  it('turns Continue off again when the time is emptied, until there is a whole one', async () => {
    const user = atStep(TIME_STEP, { day: '5', month: '11', year: '1990' });
    await user.click(within(screen.getByTestId('birth-time-input')).getByRole('group'));
    await user.keyboard('1030a');
    expect(continueButton().disabled).toBe(false);

    await user.keyboard('{ArrowLeft}{Backspace}');
    expect(continueButton().disabled).toBe(true);
    await user.keyboard('45');
    expect(continueButton().disabled).toBe(false);
    expect(useOnboardingStore.getState().getFormattedBirthData()?.time).toBe('10:45');
  });
});
