/**
 * A birth date is the same day when it is typed, stored and shown again, whatever clock
 * the browser runs on. Reported live: in a browser in Los Angeles, Settings showed an
 * Indian birth one day early, because the day had gone through UTC.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fieldsOf, toBirthData, useOnboardingStore } from '@almamesh/store';

import { birthDetailsFromBirthData } from '../birthDetailsFromBirthData';
import { birthMetaFromDetails } from '../planProfileSave';

const TYPED = { day: '5', month: '1', year: '1990' };
const PLACE = {
  city: 'Bengaluru',
  state: 'Karnataka',
  country: 'India',
  latitude: 12.97,
  longitude: 77.59,
  timezone: 'Asia/Kolkata',
};

describe('a birth date', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // At these times of day it is already another day in UTC.
  it.each([
    ['America/Los_Angeles', 480, '23:45'],
    ['Asia/Kolkata', -330, '00:15'],
  ])('on a %s clock, stays the day that was typed', (zone, offset, time) => {
    vi.stubEnv('TZ', zone);
    expect(new Date(1990, 0, 5).getTimezoneOffset()).toBe(offset);

    const setup = useOnboardingStore.getState();
    setup.setBirthDate(TYPED);
    setup.setBirthTime(time, 'exact');
    setup.setLocation(PLACE);
    const { date } = setup.getFormattedBirthData()!;
    const stored = toBirthData({ ...PLACE, name: 'Asha Example', date, time, location_name: PLACE.city, timeConfidence: 'exact' });
    expect(stored.birth_datetime_local).toBe(`1990-01-05T${time}:00`);

    const inSettings = birthDetailsFromBirthData(stored, 'Asha Example');
    expect(fieldsOf(inSettings.birth_date)).toEqual(TYPED);
    expect(inSettings.birth_time).toBe(time);
    expect(toBirthData(birthMetaFromDetails(inSettings)).birth_datetime_local).toBe(stored.birth_datetime_local);
  });
});
