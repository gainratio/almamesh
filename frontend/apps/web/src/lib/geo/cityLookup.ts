/**
 * City lookup for birthplace entry.
 *
 * `searchCities` is ONLINE-PRIMARY: it queries the Open-Meteo geocoding API
 * (see onlineGeocoder.ts) — a deliberate, owner-approved network egress.
 * The typed city string and ordinary HTTPS/request metadata leave the device.
 * When the network is unreachable (or the browser is offline) it FALLS BACK to
 * `searchCitiesOffline`,
 * which resolves a typed city to { latitude, longitude, timezone (IANA) }
 * entirely from bundled data — so birthplace search still works offline:
 *
 *   - city list: same-origin JSON batches imported into SQLite on OPFS,
 *     pre-baked from `all-the-cities` (GeoNames,
 *     population > 15k; see scripts/generate-cities.mjs). Only one batch is parsed
 *     at a time, and lookups retain bounded SQL result pages.
 *   - old and foreign names of those cities ("Bombay", "मुंबई"): otherNames.ts,
 *     for the online search too, because the geocoder knows few of them.
 *   - timezone: `tz-lookup` maps lat/lon -> IANA zone offline.
 *
 * The engine path (`toBirthInput`) fails closed without a valid IANA timezone,
 * so every search result carries one.
 */
import tzlookup from 'tz-lookup';
import { safeWarn } from '@almamesh/shared-types';

import { geocodeCitiesOnline } from './onlineGeocoder';
import { withDerivedDb, type SqlDatabase } from '../derivedDb';
import { cityCandidates, cityRowAt, cityRowFromFile, ensureCitiesImported, CITY_SQL_CANDIDATES } from './citySql';
import {
  cityDisplayName, cityMatchRank, foldPlaceText, placeLabel, placeQualifiersMatch, placeTokens, splitPlaceQuery, withoutOtherName, type CityRow,
} from './cityMatch';
import { citiesByOtherName, otherNames, OTHER_NAMES_TIMEOUT_MS, type FoundCity, type OtherName } from './otherNames';
import { insertByStanding, standingToday, type Suggestion } from './suggestionOrder';
export { cityMatchRank, citySearchText, foldPlaceText, placeRegion, type CityRow } from './cityMatch';

/** A city match ready to feed the onboarding store / engine. */
export interface CityMatch {
  /** Human display string, e.g. "Chennai, Tamil Nadu, India". */
  displayName: string;
  /** City name, e.g. "Chennai". */
  city: string;
  /** The old or foreign name it was found by, e.g. "Madras". Shown next to `city` (placeName). */
  otherName?: string;
  /** State / province / region (admin1), when the geocoder provides it. */
  state?: string;
  /** Country display name, e.g. "India". */
  country: string;
  /** ISO 3166-1 alpha-2 country code, e.g. "IN". */
  countryCode: string;
  latitude: number;
  longitude: number;
  /**
   * IANA timezone, e.g. "Asia/Kolkata". Absent only when no zone could be
   * resolved for the point; the engine path then refuses it (never 'UTC').
   */
  timezone?: string;
  /** Population — used for ranking and surfaced for disambiguation. */
  population: number;
}

/** Resolve the IANA timezone for a coordinate, offline. */
export function timezoneForCoordinates(latitude: number, longitude: number): string {
  return tzlookup(latitude, longitude);
}

function toMatch(row: CityRow): CityMatch {
  return {
    displayName: cityDisplayName(row),
    city: row.n,
    ...(row.s ? { state: row.s } : {}),
    country: row.c,
    countryCode: row.cc,
    latitude: row.lat,
    longitude: row.lon,
    timezone: timezoneForCoordinates(row.lat, row.lon),
    population: row.p,
  };
}

/**
 * Search the bundled city DB, diacritic-insensitively. A row matches when the
 * query is a substring of the (folded) city name, OR the query reads as
 * "<city> <state/country qualifiers>" where every qualifier names the row's
 * state or country ("Novato, CA" never returns Novator, Russia), OR every token
 * is a state/country qualifier. Ranks exact > prefix > substring name matches, then by
 * population, so the most likely birth city surfaces first.
 *
 * @param query - free text (city, optionally with state/country qualifiers);
 *   queries under 2 chars return [].
 * @param limit - maximum results to return (default 8).
 */
export async function searchCitiesOffline(query: string, limit = 8): Promise<CityMatch[]> {
  return (await searchCityRowsOffline(query, limit)).map(({ match }) => match);
}

function withOtherName(match: CityMatch, otherName: string): CityMatch {
  return { ...match, otherName, displayName: placeLabel(match.city, match.state, match.country, otherName) };
}

/** `index` is the city's row in the bundled list. */
export interface IndexedCityMatch extends Suggestion {
  readonly index: number;
}

/** Where an offline city lookup failed: the database session, the bundled import, or the query. */
export type CityLookupErrorCode = 'geo.city_session' | 'geo.city_import' | 'geo.city_query';

/**
 * An offline city lookup that failed, naming the step and keeping the
 * underlying error as `cause`, so diagnostics can say why (safeCauseWarn
 * prints the class/code chain, never the text). A cancellation (AbortError)
 * is never wrapped: callers still see the page-teardown signal as it is.
 */
export class CityLookupError extends Error {
  override readonly name = 'CityLookupError';
  constructor(readonly code: CityLookupErrorCode, cause: unknown) {
    super(cause instanceof Error ? cause.message : 'Offline city lookup failed.', { cause });
  }
}

export function isCancellation(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

async function atStep<T>(step: CityLookupErrorCode, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof CityLookupError || isCancellation(error)) throw error;
    throw new CityLookupError(step, error);
  }
}

/** One derived-database session with the bundled list imported; every failure names its step. */
function withCityDb<T>(work: (db: SqlDatabase) => Promise<T>): Promise<T> {
  return atStep('geo.city_session', () => withDerivedDb(async (db) => {
    await atStep('geo.city_import', () => ensureCitiesImported(db));
    return work(db);
  }));
}

/** By today's name, in bounded pages: JS retains only one page and the requested matches. */
async function citiesByTodaysName(db: SqlDatabase, query: string, tokens: readonly string[], limit: number): Promise<IndexedCityMatch[]> {
  const results: IndexedCityMatch[] = [];
  for (let offset = 0; ; offset += CITY_SQL_CANDIDATES) {
    const candidates = await cityCandidates(db, query, offset);
    // SQL uses the original rank/population/index order. Qualifier tolerance is
    // checked here; paging preserves answers even with >200 rejected candidates.
    for (const { index, row } of candidates) {
      if (cityMatchRank(row, tokens) < 0) continue;
      const match = toMatch(row);
      results.push({ index, match, standing: standingToday(match, tokens) });
      if (results.length >= limit) return results;
    }
    if (candidates.length < CITY_SQL_CANDIDATES) return results;
  }
}

/** Cities by today's name, and by the names they had before or have in other languages. */
export async function searchCityRowsOffline(typed: string, limit = 8): Promise<IndexedCityMatch[]> {
  const query = withoutOtherName(typed);
  const tokens = placeTokens(query);
  if (query.trim().length < 2 || limit <= 0 || tokens.length === 0) return [];
  const names = await otherNames();
  return withCityDb((db) => atStep('geo.city_query', async () => {
    let cities: readonly IndexedCityMatch[] = await citiesByTodaysName(db, query, tokens, limit);
    const found = await citiesByOtherName(names, tokens, (index) => cityRowAt(db, index), { limit, unfinished: true });
    for (const { index, row, name, standing } of found) {
      const listed = cities.find((city) => city.index === index);
      cities = insertByStanding(cities, { index, match: withOtherName(toMatch(row), name), standing }, listed);
    }
    return cities.slice(0, limit);
  }));
}

/** Our list and the geocoder's can put a city up to this far apart (about 11 km). */
const SAME_PLACE_DEGREES = 0.1;

/** A suburb can be as near as that, so the geocoder's place must go by one of the city's names too. */
function isSamePlace(place: CityMatch, { row, knownAs }: FoundCity): boolean {
  return place.countryCode === row.cc
    && Math.abs(place.latitude - row.lat) < SAME_PLACE_DEGREES
    && Math.abs(place.longitude - row.lon) < SAME_PLACE_DEGREES
    && knownAs.includes(foldPlaceText(place.city));
}

/** Online, a city's row comes from its file: the database may not be there yet. */
async function readRowOnline(index: number): Promise<CityRow | undefined> {
  try {
    return await cityRowFromFile(index, AbortSignal.timeout(OTHER_NAMES_TIMEOUT_MS));
  } catch (error) {
    safeWarn('geo.other_names_failed', error);
    return undefined;
  }
}

/** The geocoder's places, and our cities that go by the typed name. A city in both keeps the geocoder's record. */
async function addOtherNames(places: readonly CityMatch[], names: readonly OtherName[], query: string, limit: number): Promise<CityMatch[]> {
  const tokens = placeTokens(query);
  let cities: readonly Suggestion[] = places.map((match) => ({ match, standing: standingToday(match, tokens) }));
  for (const city of await citiesByOtherName(names, tokens, readRowOnline, { limit, unfinished: places.length < limit })) {
    const listed = cities.find(({ match }) => isSamePlace(match, city));
    const match = withOtherName(listed?.match ?? toMatch(city.row), city.name);
    cities = insertByStanding(cities, { match, standing: city.standing }, listed);
  }
  return cities.slice(0, limit).map(({ match }) => match);
}

/** "novato california": several words and no comma, so a state may hide in it. */
function spacedQualifiers(query: string): boolean {
  return !query.includes(',') && placeTokens(query).length > 1;
}

/**
 * Birthplace search — ONLINE-PRIMARY with an OFFLINE FALLBACK.
 *
 * Tries the Open-Meteo geocoder first (richer data: real state/province names +
 * a ready IANA timezone). If the browser is offline, or the request fails for
 * any reason, it transparently falls back to the bundled offline list so search
 * keeps working with no network. Queries under 2 chars short-circuit to [].
 *
 * @param typed - free text (city, optionally with state/country qualifiers).
 * @param limit - maximum results to return (default 8).
 * @param opts.language - UI language forwarded to the geocoder for localized
 *   place names (en/es/pt).
 * @param opts.signal - abort signal so a superseded keystroke cancels the
 *   in-flight geocode (prevents a slow older query overwriting newer results).
 */
export async function searchCities(
  typed: string,
  limit = 8,
  opts: { language?: string; signal?: AbortSignal } = {},
): Promise<CityMatch[]> {
  const query = withoutOtherName(typed);
  if (query.trim().length < 2) return [];

  // Skip the network when the browser reports it is offline.
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (online) {
    const names = otherNames(); // Starts with the first letters, so that the names are there when a whole one is typed.
    try {
      const found = await geocodeCitiesOnline(query, {
        language: opts.language,
        limit,
        signal: opts.signal,
      });
      // Open-Meteo reads "Novato, CA" but not "novato california": a spaced
      // multi-word query it finds nothing for is read on the device instead.
      // A one-word miss stays authoritative (no stale offline resurfacing).
      if (found.length === 0 && spacedQualifiers(query)) return searchCitiesOffline(query, limit);
      const { qualifiers } = splitPlaceQuery(query);
      return await addOtherNames(found.filter((match) => placeQualifiersMatch(match, qualifiers)), await names, query, limit);
    } catch (err) {
      // A CALLER abort (a newer keystroke superseded this query) must NOT waste
      // an offline search or resurface stale results — propagate so the caller
      // bails. (The geocoder's own 3.5s timeout aborts a DIFFERENT controller,
      // so opts.signal stays unset there and we still fall back below.)
      if (opts.signal?.aborted) throw err;
      // A genuine network/geocoder failure degrades gracefully to the bundled
      // list. Surface it in dev (this app is zero-egress, no telemetry) so a
      // systemic Open-Meteo outage isn't an invisible silent degradation.
      if (import.meta.env.DEV) {
        safeWarn('geo.online_lookup_failed', err);
      }
    }
  }
  return searchCitiesOffline(query, limit);
}
