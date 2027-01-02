/** The order of the suggestions when a city is found by an old or foreign name. */
import type { CityMatch } from './cityLookup';
import { cityMatchRank, LISTED_POPULATION, NAME_START, WHOLE_NAME } from './cityMatch';

/** How well a place answers what was typed. Higher comes first; between equals, the bigger place. */
export const STANDING = {
  /** The whole text is its name today, or another name that only this city has: Mumbai for "Bombay". */
  exact: 4,
  /** The whole text is another name of it, but a listed city is called that today: Harare for "Salisbury". */
  shared: 3,
  /** Its name today starts that way, or it is a small place with exactly that name: Bombay, New York State. */
  likely: 2,
  /** Another name of it starts that way: Mumbai for "Bomb". */
  possible: 1,
  rest: 0,
} as const;
export type Standing = (typeof STANDING)[keyof typeof STANDING];

export interface Suggestion {
  readonly match: CityMatch;
  readonly standing: Standing;
}

/** For a place found by its name today. */
export function standingToday(place: CityMatch, tokens: readonly string[]): Standing {
  const rank = cityMatchRank({ n: place.city, s: place.state, c: place.country, cc: place.countryCode }, tokens);
  const small = place.population <= LISTED_POPULATION;
  if (rank === WHOLE_NAME) return small ? STANDING.likely : STANDING.exact;
  return rank === NAME_START && !small ? STANDING.likely : STANDING.rest;
}

function outranks(a: Suggestion, b: Suggestion): boolean {
  return a.standing > b.standing || (a.standing === b.standing && a.match.population > b.match.population);
}

/**
 * Put a place where it belongs; the rest keep their order. `listed` is its own
 * entry, if the list has one already: it makes way, unless it stands as well.
 */
export function insertByStanding<Place extends Suggestion>(list: readonly Place[], place: Place, listed?: Place): readonly Place[] {
  const at = list.findIndex((other) => other === listed || outranks(place, other));
  if (at === -1) return [...list, place];
  if (!outranks(place, list[at])) return list;
  const others = list.filter((other) => other !== listed);
  return [...others.slice(0, at), place, ...others.slice(at)];
}
