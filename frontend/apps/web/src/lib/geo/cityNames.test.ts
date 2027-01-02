/**
 * Old and foreign city names, through the real search: the city files as they
 * ship, and the geocoder's own answers (recorded, see recordedFetch.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PLACE_SUGGESTION_LIMIT } from './cityMatch';
import { searchCities, searchCitiesOffline, type CityMatch } from './cityLookup';
import { installCityTestDatabase } from './__tests__/cityTestDb';
import { stubRecordedFetch } from './__tests__/recordedFetch';

installCityTestDatabase();
beforeEach(() => {
  stubRecordedFetch();
});
afterEach(() => vi.unstubAllGlobals());

const labels = (cities: readonly CityMatch[]): string[] => cities.map((city) => city.displayName);
const online = async (query: string, language = 'en') => labels(await searchCities(query, PLACE_SUGGESTION_LIMIT, { language }));
const offline = async (query: string) => labels(await searchCitiesOffline(query, PLACE_SUGGESTION_LIMIT));

const FIRST_ANSWER: readonly (readonly [typed: string, label: string])[] = [
  ['Bombay', 'Mumbai (Bombay), Maharashtra, India'],
  ['Madras', 'Chennai (Madras), Tamil Nadu, India'],
  ['Calcutta', 'Kolkata (Calcutta), West Bengal, India'],
  ['Bangalore', 'Bengaluru (Bangalore), Karnataka, India'],
  ['Poona', 'Pune (Poona), Maharashtra, India'],
  ['Baroda', 'Vadodara (Baroda), Gujarat, India'],
  ['Benares', 'Varanasi (Benares), Uttar Pradesh, India'],
  ['Trivandrum', 'Thiruvananthapuram (Trivandrum), Kerala, India'],
  ['Cochin', 'Kochi (Cochin), Kerala, India'],
  ['Allahabad', 'Prayagraj (Allahabad), Uttar Pradesh, India'],
  ['Mysore', 'Mysuru (Mysore), Karnataka, India'],
  ['मुंबई', 'Mumbai (मुंबई), Maharashtra, India'],
  ['Nueva York', 'New York City (Nueva York), New York, United States'],
  ['Londres', 'London (Londres), England, United Kingdom'],
  ['Bombay, India', 'Mumbai (Bombay), Maharashtra, India'],
  // The name as far as it has been typed.
  ['Bangalor', 'Bengaluru (Bangalore), Karnataka, India'],
  ['Trivandr', 'Thiruvananthapuram (Trivandrum), Kerala, India'],
  // A label of this app, searched again.
  ['Mumbai (Bombay), Maharashtra, India', 'Mumbai, Maharashtra, India'],
];

describe('a city typed by its old name or in another language', () => {
  it.each(FIRST_ANSWER)('online, %s comes first as "%s"', async (typed, label) => {
    expect((await online(typed))[0]).toBe(label);
  });

  it.each(FIRST_ANSWER)('offline, %s comes first as "%s"', async (typed, label) => {
    expect((await offline(typed))[0]).toBe(label);
  });

  it.each([
    ['es', 'Bombay', 'Mumbai (Bombay), Maharashtra, India'],
    ['pt', 'Bombaim', 'Mumbai (Bombaim), Maharashtra, India'],
    ['pt', 'Nova York', 'New York City (Nova York), New York, United States'],
    ['hi', 'मुंबई', 'Mumbai (मुंबई), Maharashtra, India'],
  ])('with the app in %s, %s comes first as "%s"', async (language, typed, label) => {
    expect((await online(typed, language))[0]).toBe(label);
  });

  it('carries the city itself: coordinates, zone, and its name today', async () => {
    const [bombay] = await searchCities('Bombay', 1);
    expect(bombay).toMatchObject({ city: 'Mumbai', otherName: 'Bombay', state: 'Maharashtra', countryCode: 'IN', timezone: 'Asia/Kolkata' });
    expect(bombay?.latitude).toBeCloseTo(19.07, 2);
    expect(bombay?.longitude).toBeCloseTo(72.88, 2);
  });

  it('keeps the geocoder\'s own record when it knows the city, and lists the city once', async () => {
    const cities = await searchCities('Poona', PLACE_SUGGESTION_LIMIT);
    expect(cities[0]).toMatchObject({ city: 'Pune', otherName: 'Poona', population: 3_124_458 });
    expect(cities.filter(({ city }) => city === 'Pune')).toHaveLength(1);
  });
});

describe('a name that several places have', () => {
  it('Salisbury: the towns called that today, then Harare, then the villages', async () => {
    expect(await online('Salisbury')).toEqual([
      'Salisbury, North Carolina, United States',
      'Salisbury, Maryland, United States',
      'Salisbury, England, United Kingdom',
      'Harare (Salisbury), Zimbabwe',
      'Salisbury, Massachusetts, United States',
      'Salisbury, Missouri, United States',
    ]);
    expect(await offline('Salisbury')).toEqual([
      'Salisbury, England, United Kingdom',
      'Salisbury, North Carolina, United States',
      'Salisbury, Maryland, United States',
      'Harare (Salisbury), Zimbabwe',
    ]);
  });

  it('Jainagar in Bihar comes before Jaipur, which some also call that', async () => {
    expect(await offline('Jainagar')).toEqual(['Jainagar, Bihar, India', 'Jaipur (Jainagar), Rajasthan, India']);
  });

  it('two cities with the same old name are both there, the bigger one first', async () => {
    expect((await offline('Sverdlovsk')).slice(0, 2)).toEqual([
      'Yekaterinburg (Sverdlovsk), Sverdlovsk Oblast, Russia',
      'Dovzhansk (Sverdlovsk), Luhansk, Ukraine',
    ]);
  });

  it('a city that got a new name keeps the place it had under the one before', async () => {
    expect((await offline('Odessa')).slice(0, 2)).toEqual(['Odesa (Odessa), Ukraine', 'Odessa, Texas, United States']);
    expect((await online('Odessa')).slice(0, 2)).toEqual(['Odesa (Odessa), Ukraine', 'Odessa, Texas, United States']);
  });

  it('a state or country after the name still decides', async () => {
    expect(await offline('Salisbury, Zimbabwe')).toEqual(['Harare (Salisbury), Zimbabwe']);
    expect(await offline('Salisbury, MD')).toEqual(['Salisbury, Maryland, United States']);
  });
});

describe('a name of today is answered as before', () => {
  it.each([
    ['en', 'Chennai', ['Chennai, Tamil Nadu, India', 'Chennaikan Koppal, Karnataka, India']],
    ['en', 'Delhi', ['Delhi, National Capital Territory of Delhi, India', 'Delhi, New York, United States', 'Delhi, California, United States', 'Delhi, Louisiana, United States', 'Delhi, Iowa, United States', 'Delhi, Ontario, Canada']],
    ['en', 'Medina', ['Medina, Saudi Arabia', 'Medina, Ohio, United States', 'Medina, Cundinamarca, Colombia', 'Medina, Northern Mindanao, Philippines', 'Medina, New York, United States', 'Medina, Tennessee, United States']],
    ['hi', 'दिल्ली', ['दिल्ली, भारत']],
  ])('with the app in %s, %s lists just what the geocoder found', async (language, typed, cities) => {
    expect(await online(typed, language)).toEqual(cities);
  });

  it('a name in the language of the app stands alone, without a second name', async () => {
    expect((await online('Nueva York', 'es'))[0]).toBe('Nueva York, Estados Unidos');
    expect((await online('Londres', 'pt'))[0]).toBe('Londres, Inglaterra, Reino Unido');
    expect((await online('बंगलौर', 'hi'))[0]).toBe('बंगलौर, कर्नाटक, भारत');
    expect((await offline('New York'))[0]).toBe('New York City, New York, United States');
  });
});
