import { useProfilesStore, type Profile } from '@almamesh/store';

/**
 * Whose chart the setup form makes: the person its link names
 * (`/onboarding?person=<id>`), else the active person. Nobody on a first visit.
 */
export function onboardingPerson(link: URLSearchParams): Profile | undefined {
  const { profiles, activeProfileId } = useProfilesStore.getState();
  return profiles[link.get('person') ?? ''] ?? profiles[activeProfileId ?? ''];
}
