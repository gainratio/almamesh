/** Setup, birth date: what is in the three fields is the date, and the time step repeats it in words. */
import '../../i18n/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useOnboardingStore } from '@almamesh/store';

vi.mock('../../providers/AlmaMeshRuntimeProvider', () => ({
  useChartEngine: () => ({ engine: null, error: null, startBootstrap: () => undefined }),
}));

import OnboardingPage from '../Onboarding';

const MUMBAI = { city: 'Mumbai', state: 'Maharashtra', country: 'India', timezone: 'Asia/Kolkata' };

function atTheDateStep() {
  const setup = useOnboardingStore.getState();
  setup.reset();
  setup.setName('Asha Example');
  setup.setLocation({ ...MUMBAI, latitude: 19.07, longitude: 72.87 });
  setup.goToStep(2);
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
    const user = atTheDateStep();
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

  it.each(['typed', 'pasted'])('does not go on with 19 March when "1980-03-04" is %s into the day box', async (how) => {
    const user = atTheDateStep();
    await user.click(screen.getByLabelText('Day'));
    await (how === 'typed' ? user.keyboard('1980-03-04') : user.paste('1980-03-04'));
    await user.selectOptions(screen.getByLabelText('Month'), 'March');
    await user.type(screen.getByLabelText('Year'), '1980');
    expect(useOnboardingStore.getState().getFormattedBirthData()).toBeNull();
    expect(continueButton().disabled).toBe(true);
    expect(screen.getByText('Write the day with one or two digits.')).toBeTruthy();
  });

  it('repeats the date in words on the time step, as it stands in the fields', async () => {
    const user = atTheDateStep();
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
