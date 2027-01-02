/**
 * Leaves the names of one place out of a text: the city, and its state or country. A name counts
 * however it is written ("Sao Paulo", "Curitiba/PR", "Brasil"), and each becomes one LEFT_OUT.
 * homePrivacy.ts uses this for the city where the person lives now.
 */
import { LEFT_OUT } from '@almamesh/llm';
import { SUPPORTED_LANGUAGES } from '@almamesh/store';

import { foldPlaceText, stateAbbreviation } from './geo/cityMatch';

/** Cities that are also words of every reading (a planet, a sign, a mansion, a month). */
const READING_WORDS: ReadonlySet<string> = new Set(['dasha', 'jupiter', 'leo', 'march', 'marte', 'mula', 'rohini', 'tula']);
/** Places that in small letters are everyday words: a gap there would give the name away. */
const EVERYDAY_WORDS: ReadonlySet<string> = new Set(['central', 'como', 'natal', 'nice', 'normal', 'orange', 'para', 'reading', 'sector', 'us', 'victoria']);
/** What people and AIs write for a country besides its name. */
const SHORT_COUNTRY_NAMES: Readonly<Record<string, readonly string[]>> = {
  'United States': ['US', 'USA'], 'United Kingdom': ['UK'], 'United Arab Emirates': ['UAE'],
};
/** Letters that no accent rule turns into the one people type. */
const TYPED_AS: Readonly<Record<string, string>> = { ı: 'i', ł: 'l', Ł: 'L', ø: 'o', Ø: 'O', đ: 'd', Đ: 'D', ß: 'ss' };

/** A district that the city list writes into the name: "Halle (Saale)", "Marseille 13". */
const DISTRICT = /\s*(?:\(.*|\d+)$/u;
/** A state's short code ("PR"), and what stands before it or the state: "Curitiba, PR", "Curitiba/PR", "Curitiba (PR)". */
const SHORT_CODE = /^[A-Z]{2,3}$/;
const LINK = /^\s*[,/(–-]\s*$/;

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const COUNTRY_CODES = LETTERS.flatMap((first) => LETTERS.map((second) => first + second));
/** Every answer of {@link countryNames}: the browser's own list takes about a millisecond to search. */
const namesByCountry = new Map<string, readonly string[]>();

/** The country as the app's languages and people's short forms name it: "Brasil", "USA". */
function countryNames(country: string): readonly string[] {
  const found = namesByCountry.get(country);
  if (found) return found;
  const names = (language: string) => new Intl.DisplayNames([language], { type: 'region', fallback: 'none' });
  const english = names('en');
  const code = COUNTRY_CODES.find((candidate) => english.of(candidate) === country);
  const translated = code === undefined ? [] : SUPPORTED_LANGUAGES.flatMap((language) => names(language).of(code) ?? []);
  const all = [country, ...translated, ...(SHORT_COUNTRY_NAMES[country] ?? [])];
  namesByCountry.set(country, all);
  return all;
}

/** Text as it is compared: no accents, and no capitals when people typed it. */
function plain(text: string, typed: boolean): string {
  const bare = text.normalize('NFD').replace(/[\u0300-\u036f]/gu, '').replace(/[ıłŁøØđĐß]/gu, (letter) => TYPED_AS[letter] ?? letter);
  return typed ? bare.toLowerCase() : bare;
}

interface Word {
  /** What separates it from the word before. */
  readonly gap: string;
  readonly raw: string;
  readonly plain: string;
}

function wordsOf(text: string, typed: boolean): { readonly words: readonly Word[]; readonly tail: string } {
  const parts = text.split(/([\p{L}\p{M}\p{N}]+)/u); // what separates the words stands at the even places
  const words = parts.flatMap((raw, index) => (index % 2 === 1 ? [{ gap: parts[index - 1] ?? '', raw, plain: plain(raw, typed) }] : []));
  return { words, tail: parts.at(-1) ?? '' };
}

/** A name without what separates its words, so that "Saint-Denis" is "Saint Denis" and "D.C." is "DC". */
interface Name {
  readonly text: string;
  readonly length: number;
}

interface PlaceNames {
  readonly city: readonly Name[];
  readonly region: readonly Name[];
  /** Postal codes ("CA"): they count only right behind the place. */
  readonly codes: readonly Name[];
}

/** The names in a label of the city list: "City, State, Country". */
function namesOf(label: string, typed: boolean): PlaceNames {
  const [city = '', ...region] = label.split(',').map((part) => part.trim());
  const name = (text: string): Name => {
    const { words } = wordsOf(text, typed);
    return { text: words.map((word) => word.plain).join(''), length: words.length };
  };
  return {
    city: [label, ...city.split('/').flatMap((part) => [part, part.replace(DISTRICT, '')])].map(name),
    region: region.flatMap((part, index) => (index === region.length - 1 ? countryNames(part) : [part])).map(name),
    codes: region.flatMap((part) => stateAbbreviation(part)?.toUpperCase() ?? []).map(name),
  };
}

const joined = (words: readonly Word[], at: number, count: number): string => words.slice(at, at + count).map((word) => word.plain).join('');

/** How many words from `at` on spell the longest of `names`; 0 when none of them stands there. */
function spelled(words: readonly Word[], at: number, names: readonly Name[]): number {
  const first = words[at]?.plain;
  if (first === undefined) return 0;
  return names.filter((name) => name.text.startsWith(first)).reduce((longest, name) => {
    for (let count = name.length; count > longest; count -= 1) if (joined(words, at, count) === name.text) return count;
    return longest;
  }, 0);
}

/** How many words from `at` on are the state, the country or a code that stands right behind the place. */
function regionBehind(words: readonly Word[], at: number, names: PlaceNames): number {
  const word = words[at];
  if (!word || (EVERYDAY_WORDS.has(word.raw) && !LINK.test(word.gap))) return 0;
  return spelled(words, at, names.region) || spelled(words, at, names.codes) || (SHORT_CODE.test(word.raw) && LINK.test(word.gap) ? 1 : 0);
}

/** "Vadodara, India": a gap at the end of another city's name would tell the country. */
const endsAnotherName = (words: readonly Word[], at: number): boolean => /^\s*,\s*$/.test(words[at]?.gap ?? '') && /\p{L}/u.test(words[at - 1]?.raw ?? '');

/** How many words from `at` on name the place; `behind` says that the word before them did. */
function placeAt(words: readonly Word[], at: number, behind: boolean, names: PlaceNames, known: ReadonlySet<string>): number {
  const attached = behind ? regionBehind(words, at, names) : 0;
  if (attached > 0) return attached;
  const raw = (count: number) => words.slice(at, at + count).map((word) => word.raw).join('');
  const stays = (count: number) => EVERYDAY_WORDS.has(raw(count)) || known.has(joined(words, at, count));
  const city = spelled(words, at, names.city);
  if (city > 0 && (regionBehind(words, at + city, names) > 0 || !(stays(city) || READING_WORDS.has(foldPlaceText(raw(city)))))) return city;
  const region = spelled(words, at, names.region);
  return stays(region) || endsAnotherName(words, at) ? 0 : region;
}

export interface PlaceHiderOptions {
  /** The text was typed by a person, who may write "curitiba". An AI writes names with their capitals. */
  readonly typed?: boolean;
  /** A place the AI was told (a trip's label): a name that both places share stays. */
  readonly told?: string;
}

/** A function that leaves the names of the place `label` out of a text. */
export function placeHider(label: string, { typed = false, told }: PlaceHiderOptions = {}): (text: string) => string {
  const names = namesOf(label, typed);
  const known = new Set(told === undefined ? [] : Object.values(namesOf(told, typed)).flat().map((name) => name.text));
  return (text) => {
    const { words, tail } = wordsOf(text, typed);
    let kept = '';
    let leftOut = false;
    for (let at = 0; at < words.length;) {
      const count = placeAt(words, at, leftOut, names, known);
      leftOut = count > 0;
      kept += words[at]!.gap + (leftOut ? LEFT_OUT : words[at]!.raw);
      at += count || 1;
    }
    return kept + tail;
  };
}

/** Every IANA zone name ("America/Sao_Paulo", "America/Argentina/Salta", "Etc/GMT+3"). */
const TIME_ZONE = /(?:Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Etc|Europe|Indian|Pacific)(?:\/[\w+-]+)+/gu;

/** Time zone names tell where somebody is, so none of them goes into a text for the AI. */
export const withoutTimeZones = (text: string): string => text.replace(TIME_ZONE, LEFT_OUT);
