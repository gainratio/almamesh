/**
 * The names the bundled cities had before or have in other languages, from
 * GeoNames: "Bombay", "Londres", "मुंबई". The file is small enough to keep in
 * memory (11,000 names), so the online search can use it without the database.
 */
import { safeWarn } from '@almamesh/shared-types';

import manifest from '../../data/cities.manifest.json';
import { cityMatchRank, foldPlaceText, MIN_UNFINISHED_WORD, NAME_START, WHOLE_NAME, type CityRow } from './cityMatch';
import { readCityFile } from './citySql';
import { STANDING, type Standing } from './suggestionOrder';

/** public/cities/other-names.json, made by scripts/generate-cities.mjs. */
export interface OtherNamesFile {
  /** By row of the city list: "Bombay|Bombaim|मुंबई", or "" for none. */
  readonly names: readonly string[];
  /** The same, for names another listed city has today: "Salisbury" for Harare. */
  readonly shared: Readonly<Record<string, string>>;
}

export interface OtherName {
  readonly index: number;
  readonly name: string;
  readonly folded: string;
  readonly shared: boolean;
}

/** A listed city that fits the typed text by one of its other names. */
export interface FoundCity {
  readonly index: number;
  readonly row: CityRow;
  readonly name: string;
  readonly standing: Standing;
  /** All its names, folded: today's and the others. */
  readonly knownAs: readonly string[];
}

/** As long as the geocoder may take: later, they are no help to someone typing. */
export const OTHER_NAMES_TIMEOUT_MS = 3500;

// The hash makes sure it is the file this version was built with, so its shape needs no second check.
const readOtherNames = async (): Promise<OtherNamesFile> =>
  (await readCityFile('other-names.json', manifest.otherNamesHash, AbortSignal.timeout(OTHER_NAMES_TIMEOUT_MS))) as OtherNamesFile;

function toList({ names, shared }: OtherNamesFile): OtherName[] {
  const split = (index: number, joined: string, isShared: boolean): OtherName[] =>
    joined.split('|').filter(Boolean).map((name) => ({ index, name, folded: foldPlaceText(name), shared: isShared }));
  return names.flatMap((joined, index) => [...split(index, joined, false), ...split(index, shared[index] ?? '', true)]);
}

let thisVisit: Promise<readonly OtherName[]> | undefined;

/**
 * Every other name, the biggest city's first. Read once per visit. If that
 * fails, the search goes on without them and the next one tries again.
 */
export function otherNames(read: () => Promise<OtherNamesFile> = readOtherNames): Promise<readonly OtherName[]> {
  thisVisit ??= read().then(toList).catch((error: unknown) => {
    thisVisit = undefined;
    safeWarn('geo.other_names_failed', error);
    return [];
  });
  return thisVisit;
}

/** "bombay" and "bombay india" have the whole name "Bombay". */
const isWhole = (typed: string, { folded }: OtherName): boolean => `${typed} `.startsWith(`${folded} `);

/** "bomb" stops inside "Bombay", so the word is still being typed. "new york" does not stop inside "New York Van Java". */
const isStarted = (typed: string, { folded }: OtherName): boolean =>
  typed.length >= MIN_UNFINISHED_WORD && folded.startsWith(typed) && folded[typed.length] !== ' ';

/** One name per city that may fit, those typed in full first. */
function candidates(names: readonly OtherName[], typed: string, unfinished: boolean): OtherName[] {
  const whole = names.filter((name) => isWhole(typed, name));
  const started = unfinished ? names.filter((name) => isStarted(typed, name)) : [];
  const byCity = new Map<number, OtherName>();
  for (const name of [...whole, ...started]) if (!byCity.has(name.index)) byCity.set(name.index, name);
  return [...byCity.values()];
}

function standingOf(rank: number, shared: boolean): Standing | undefined {
  if (rank === WHOLE_NAME) return shared ? STANDING.shared : STANDING.exact;
  return rank === NAME_START ? STANDING.possible : undefined;
}

/** `readRow` gets a city's row by its number, from the database or from its file. */
export async function citiesByOtherName(
  names: readonly OtherName[],
  tokens: readonly string[],
  readRow: (index: number) => Promise<CityRow | undefined>,
  { limit, unfinished }: { limit: number; unfinished: boolean },
): Promise<FoundCity[]> {
  const found: FoundCity[] = [];
  for (const { index, name, shared } of candidates(names, tokens.join(' '), unfinished)) {
    if (found.length === limit) break;
    const row = await readRow(index);
    const standing = row && standingOf(cityMatchRank({ ...row, n: name }, tokens), shared);
    if (!standing) continue;
    const knownAs = [foldPlaceText(row.n), ...names.filter((other) => other.index === index).map(({ folded }) => folded)];
    found.push({ index, row, name, standing, knownAs });
  }
  return found;
}
