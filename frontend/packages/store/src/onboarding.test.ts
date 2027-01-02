/**
 * Onboarding store — step-order regression.
 *
 * CONTEXT: the UI flow order is name(1) → birth-date(2) → birth-LOCATION(3)
 * → birth-TIME(4) → life-events(5) (Onboarding's STEP_KEYS), and Onboarding
 * syncs its local step key FROM the store's `currentStep` via an effect.
 * `isStepValid` still encoded the pre-reorder numbering (3=time, 4=city),
 * so `nextStep()` leaving the LOCATION step validated the (empty) TIME and
 * silently refused to increment — the store lagged one step behind the UI.
 * The first Continue on the birth-time step then incremented the store to 4
 * and the sync effect yanked the UI straight back to birth-time: the user's
 * first click after typing the time appeared "swallowed" and needed a retry.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from 'zustand/vanilla';

import { fieldsOf } from './dateFields';
import { onboardingStoreCreator, type OnboardingStore, useOnboardingStore } from './onboarding';
import { useProfilesStore } from './profiles';

describe('onboarding store — step validation follows the flow order', () => {
  let store: ReturnType<typeof createStore<OnboardingStore>>;

  beforeEach(() => {
    store = createStore<OnboardingStore>(onboardingStoreCreator);
  });

  it('validates steps in flow order: 1=name, 2=date, 3=location, 4=time', () => {
    const s = store.getState();
    s.setName('Test Native');
    s.setBirthDate(fieldsOf('1990-01-15'));
    s.setLocation({ city: 'New York', state: 'NY', country: 'US' });
    // No birth time yet: location (3) is valid, time (4) is not.
    expect(store.getState().isStepValid(3)).toBe(true);
    expect(store.getState().isStepValid(4)).toBe(false);

    store.getState().setBirthTime('10:30', 'exact');
    expect(store.getState().isStepValid(4)).toBe(true);
  });

  it('only a whole, real day opens the date step (2), and a broken one closes it again', () => {
    const opensFor = (day: string, month: string, year: string): boolean => {
      store.getState().setBirthDate({ day, month, year });
      return store.getState().isStepValid(2);
    };
    expect(store.getState().isStepValid(2)).toBe(false);
    expect(opensFor('5', '1', '1990')).toBe(true);
    expect(opensFor('5', '1', '90')).toBe(false);
    expect(opensFor('5', '1', '1990')).toBe(true);
    expect(opensFor('31', '4', '1990')).toBe(false);
    expect(opensFor('', '', '')).toBe(false);
  });

  it('unknown time confidence satisfies the time step (4) without a time', () => {
    expect(store.getState().isStepValid(4)).toBe(false);
    store.getState().setBirthTime('', 'unknown');
    expect(store.getState().isStepValid(4)).toBe(true);
  });

  it('nextStep() walks the whole flow without stalling (the swallowed-Continue regression)', () => {
    const s = store.getState();
    expect(store.getState().currentStep).toBe(1);

    s.setName('Test Native');
    store.getState().nextStep(); // leave name
    expect(store.getState().currentStep).toBe(2);

    s.setBirthDate(fieldsOf('1990-01-15'));
    store.getState().nextStep(); // leave birth-date
    expect(store.getState().currentStep).toBe(3);

    // Leave LOCATION with NO time entered yet — this is where the old
    // numbering stalled the store (it validated the empty time instead of
    // the city), making the store lag the UI by one step.
    s.setLocation({ city: 'New York', state: 'NY', country: 'US' });
    store.getState().nextStep();
    expect(store.getState().currentStep).toBe(4);

    // First advance off the TIME step must land in one call.
    store.getState().setBirthTime('10:30', 'exact');
    store.getState().nextStep();
    expect(store.getState().currentStep).toBe(5);
  });
});

describe('onboarding store — daylight-saving edges block the time step until resolved', () => {
  let store: ReturnType<typeof createStore<OnboardingStore>>;
  const LA = { city: 'Los Angeles', state: 'CA', country: 'US', latitude: 34.05, longitude: -118.24, timezone: 'America/Los_Angeles' };

  beforeEach(() => {
    store = createStore<OnboardingStore>(onboardingStoreCreator);
    store.getState().setName('Test Native');
    store.getState().setLocation(LA);
  });

  it('rejects a time that never existed (spring-forward gap)', () => {
    store.getState().setBirthDate(fieldsOf('2024-03-10'));
    store.getState().setBirthTime('02:30', 'exact');
    expect(store.getState().localTimeStatus()).toBe('nonexistent');
    expect(store.getState().isStepValid(4)).toBe(false);
  });

  it('requires a choice for a time that happened twice, then accepts it', () => {
    store.getState().setBirthDate(fieldsOf('2024-11-03'));
    store.getState().setBirthTime('01:30', 'exact');
    expect(store.getState().localTimeStatus()).toBe('ambiguous');
    expect(store.getState().isStepValid(4)).toBe(false);
    store.getState().setDstFold('later');
    expect(store.getState().isStepValid(4)).toBe(true);
    expect(store.getState().data.dstFold).toBe('later');
  });

  it('drops a stale choice when the time changes', () => {
    store.getState().setBirthDate(fieldsOf('2024-11-03'));
    store.getState().setBirthTime('01:30', 'exact');
    store.getState().setDstFold('earlier');
    store.getState().setBirthTime('01:45', 'exact');
    expect(store.getState().data.dstFold).toBeUndefined();
    expect(store.getState().isStepValid(4)).toBe(false);
  });

  it('accepts an ordinary time', () => {
    store.getState().setBirthDate(fieldsOf('2024-01-10'));
    store.getState().setBirthTime('20:00', 'exact');
    expect(store.getState().localTimeStatus()).toBe('unique');
    expect(store.getState().isStepValid(4)).toBe(true);
  });
});

describe('onboarding store — the day the chart is made for', () => {
  const MUMBAI = { city: 'Mumbai', state: '', country: 'India', latitude: 19.07, longitude: 72.87, timezone: 'Asia/Kolkata' };

  it('is the one in the fields, with zeros added, or there is no chart to make', () => {
    const store = createStore<OnboardingStore>(onboardingStoreCreator);
    store.getState().setLocation(MUMBAI);
    store.getState().setBirthTime('05:45', 'exact');
    store.getState().setBirthDate({ day: '5', month: '1', year: '1990' });
    expect(store.getState().getFormattedBirthData()?.date).toBe('1990-01-05');
    store.getState().setBirthDate({ day: '5', month: '1', year: '' });
    expect(store.getState().getFormattedBirthData()).toBeNull();
    expect(store.getState().localTimeStatus()).toBe('incomplete');
  });
});

describe('onboarding store — "I don\'t know" sends noon, never a stale clock', () => {
  let store: ReturnType<typeof createStore<OnboardingStore>>;
  const LA = { city: 'Los Angeles', state: 'CA', country: 'US', latitude: 34.05, longitude: -118.24, timezone: 'America/Los_Angeles' };

  beforeEach(() => {
    store = createStore<OnboardingStore>(onboardingStoreCreator);
    store.getState().setName('Test Native');
    store.getState().setLocation(LA);
    store.getState().setBirthDate(fieldsOf('2024-03-10'));
  });

  it('replaces a typed gap time with 12:00 once the time is marked unknown', () => {
    store.getState().setBirthTime('02:30', 'exact');
    expect(store.getState().isStepValid(4)).toBe(false);
    store.getState().setBirthTime('02:30', 'unknown');
    expect(store.getState().localTimeStatus()).toBe('unique');
    expect(store.getState().isStepValid(4)).toBe(true);
    expect(store.getState().getFormattedBirthData()?.time).toBe('12:00');
  });
});

describe('setup belongs to the person it was typed for', () => {
  const people = useProfilesStore.getState();
  const typed = { name: 'Test Native', birthDate: fieldsOf('1990-01-15') };

  beforeEach(() => {
    useProfilesStore.setState({ profiles: {}, activeProfileId: null, hydrated: true });
    const setup = useOnboardingStore.getState();
    setup.reset();
    setup.setName(typed.name);
    setup.setBirthDate(typed.birthDate);
  });

  it('and starts over, under their name, when another person takes over', () => {
    people.createProfile('Somebody Else');
    expect(useOnboardingStore.getState().data).toMatchObject({ name: 'Somebody Else', birthDate: fieldsOf('') });
  });

  it('but not while the chart is made, which is when the first person is created', () => {
    useOnboardingStore.getState().setLoading(true);
    people.createProfile(typed.name);
    expect(useOnboardingStore.getState().data).toMatchObject(typed);
  });

  it('and not when the people on this device are only now read from the disk', () => {
    useProfilesStore.setState({ hydrated: false });
    useProfilesStore.setState({ activeProfileId: 'on-disk' });
    expect(useOnboardingStore.getState().data).toMatchObject(typed);
  });
});
