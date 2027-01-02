/**
 * extract-city-names.mjs: keep the other names of our cities from GeoNames, and the state each is in today.
 *
 * GeoNames (CC BY 4.0) lists every name of a city: old ones, and those in other
 * languages. Its table is 790 MB, so this script keeps only our own cities and
 * the names people type into AlmaMesh, in data/geonames-city-names.tsv. The
 * build of the city list (generate-cities.mjs) reads that file and needs no
 * download. Run this only to pick up new names, in an empty folder:
 *
 *   curl -O https://download.geonames.org/export/dump/cities15000.zip
 *   curl -O https://download.geonames.org/export/dump/alternateNamesV2.zip
 *   unzip cities15000.zip && unzip alternateNamesV2.zip alternateNamesV2.txt
 *   node <repo>/frontend/scripts/extract-city-names.mjs cities15000.txt alternateNamesV2.txt
 *
 * Output, one line per city: GeoNames id, its name today, its other names
 * joined by "|", the best spelling first, and the code of its state if that has
 * changed: Vietnam numbered its provinces anew in 2025.
 */
import { createReadStream, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { bundledCities } from './bundled-cities.mjs';

/** Where cities15000.txt has the code of the state or province. */
const STATE_COLUMN = 10;
const OUTPUT = resolve(dirname(fileURLToPath(import.meta.url)), 'data/geonames-city-names.tsv');

/**
 * GeoNames gives "Poona", "Baroda" and "Cawnpore" no language at all. Such names
 * are kept for India and its neighbours; elsewhere they are mostly spelling noise.
 */
const UNTAGGED = '';
const UNTAGGED_COUNTRIES = new Set(['IN', 'PK', 'BD', 'NP', 'LK', 'MM', 'BT', 'MV']);
/**
 * The app's languages, then close relatives that fill their gaps: Brazil's
 * "Nova York" is filed only under Galician (gl), "मुंबई" only under Marathi (mr).
 * The order decides which spelling is shown: "Cochin" before "Cochín".
 */
const LATIN_LANGUAGES = ['en', UNTAGGED, 'es', 'pt', 'pt-BR', 'gl'];
const HINDI_SCRIPT_LANGUAGES = ['hi', 'mr', 'ne'];
const LANGUAGE_ORDER = [...LATIN_LANGUAGES, ...HINDI_SCRIPT_LANGUAGES];
/** Codes and web links that share the language column with real languages. */
const NOT_A_LANGUAGE = /^(link|wkdt|post|iata|icao|faac|abbr|unlc|phon|piny|tcid|fr_1793)$/;
/** Notes among the names, such as "गाजियाबाद, उत्तर प्रदेश". */
const NOT_A_NAME = /[\d,/()|]/;
const LATIN_SCRIPT = /^[\P{L}\p{Script=Latin}]+$/u;
const HINDI_SCRIPT = /\p{Script=Devanagari}/u;

/** Old names are kept in any language: "Batavia" is filed under Dutch, "Smyrna" under none. */
function isKept({ language, name, historic }, country) {
  if (NOT_A_LANGUAGE.test(language) || NOT_A_NAME.test(name)) return false;
  if (HINDI_SCRIPT.test(name)) return HINDI_SCRIPT_LANGUAGES.includes(language);
  if (!LATIN_SCRIPT.test(name)) return false;
  if (historic) return true;
  return language === UNTAGGED ? UNTAGGED_COUNTRIES.has(country) : LATIN_LANGUAGES.includes(language);
}

/** Place in LANGUAGE_ORDER; a name in none of its languages goes last. */
function preference({ language }) {
  const place = LANGUAGE_ORDER.indexOf(language);
  return place === -1 ? LANGUAGE_ORDER.length : place;
}

async function* readColumns(path) {
  for await (const line of createInterface({ input: createReadStream(path, 'utf8') })) yield line.split('\t');
}

async function extract(citiesPath, namesPath) {
  const cities = new Map(bundledCities().map((city) => [String(city.cityId), { ...city, today: city.name, names: [] }]));
  for await (const columns of readColumns(citiesPath)) {
    const [id, today] = columns;
    if (cities.has(id)) Object.assign(cities.get(id), { today, state: columns[STATE_COLUMN] });
  }
  for await (const [, id, language, name, , , , historic] of readColumns(namesPath)) {
    const city = cities.get(id);
    const row = { language, name, historic: historic === '1' };
    if (city && isKept(row, city.country)) city.names.push(row);
  }
  return cities;
}

/** One line, or none when GeoNames adds nothing to what the list already has. */
function toLine([id, { name: before, today, adminCode, state = adminCode, names }]) {
  const best = names.toSorted((a, b) => preference(a) - preference(b)).map(({ name }) => name);
  const others = [...new Set(best)].filter((name) => name !== today);
  const moved = state === adminCode ? [] : [state];
  return others.length + moved.length > 0 || today !== before ? `${[id, today, others.join('|'), ...moved].join('\t')}\n` : '';
}

const [citiesPath, namesPath] = process.argv.slice(2);
if (!citiesPath || !namesPath) throw new Error('Usage: extract-city-names.mjs cities15000.txt alternateNamesV2.txt');
writeFileSync(OUTPUT, [...(await extract(citiesPath, namesPath))].map(toLine).join(''));
