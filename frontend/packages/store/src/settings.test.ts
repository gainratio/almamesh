import { beforeEach, describe, expect, it } from 'vitest';

import { fieldsOf } from './dateFields';
import { useProfilesStore } from './profiles';
import { useSettingsStore } from './settings';

describe('unsaved edits to birth details', () => {
  const people = useProfilesStore.getState();
  let bruno: string;
  let asha: string;

  beforeEach(() => {
    bruno = people.createProfile('Bruno Example');
    asha = people.createProfile('Asha Example');
    people.setActiveProfile(bruno);
    useSettingsStore.getState().setPendingChange('birth_date', fieldsOf('1985-07-04'));
  });

  it('do not follow you to the next person', () => {
    people.setActiveProfile(asha);
    expect(useSettingsStore.getState().pendingChanges).toEqual({});
    expect(useSettingsStore.getState().isDirty).toBe(false);
  });

  it('stay while it is still the same person', () => {
    people.renameProfile(bruno, 'Bruno E. Example');
    expect(useSettingsStore.getState().pendingChanges).toEqual({ birth_date: fieldsOf('1985-07-04') });
  });
});
