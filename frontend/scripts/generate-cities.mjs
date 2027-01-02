/**
 * generate-cities.mjs: build the bundled city list and the other names of its cities.
 *
 * A birthplace must resolve to { latitude, longitude } without a network, so the
 * list ships with the app as static JSON. Country codes become names through
 * `countries-list`; the IANA zone is looked up from lat/lon at runtime.
 *
 * Run: `bun run --filter @almamesh/web data:cities`. It needs no download. Three
 * sources, all GeoNames (CC BY 4.0), joined by GeoNames id or admin code:
 *   - the `all-the-cities` package: the cities themselves (bundled-cities.mjs);
 *   - data/geonames-admin1CodesASCII.txt: states and provinces, so "Novato, CA"
 *     can be told from "Novator, Russia" on the device;
 *   - data/geonames-city-names.tsv: each city's name and state today and its
 *     other names (extract-city-names.mjs), so "Bombay" and "मुंबई" find Mumbai.
 *
 * Rows use compact keys to shrink the download:
 *   { n: name, s?: admin1 name, c: countryName, cc: ISO2, lat, lon, p: population }
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { foldPlaceText } from '../apps/web/src/lib/geo/cityMatch.ts';
import { bundledCities } from './bundled-cities.mjs';
import { writeCityFiles } from './split-cities.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(here, '../apps/web');
const { countries } = createRequire(resolve(webRoot, 'package.json'))('countries-list');

function readColumns(file) {
  return readFileSync(resolve(here, 'data', file), 'utf8').trimEnd().split('\n').map((line) => line.split('\t'));
}

/** Today's name, the others, and the state if it has a new code, by GeoNames id. A city GeoNames adds nothing to is not in the file. */
function readCityNames() {
  return new Map(readColumns('geonames-city-names.tsv').map(([id, today, others, state]) => [Number(id), { today, others: others.split('|'), state }]));
}

/** Each name once, and never the one the row already carries. Hindi has a short spelling today, "मुंबई", and a longer old one, "मुम्बई". */
function distinctNames(names, today) {
  const shortest = new Map();
  for (const name of names) {
    const folded = foldPlaceText(name);
    const kept = shortest.get(folded);
    if (!kept || name.length < kept.length) shortest.set(folded, name);
  }
  shortest.delete(foldPlaceText(today));
  return [...shortest.values()];
}

function toRow(city, states) {
  const state = states.get(`${city.country}.${city.adminCode}`);
  const [lon, lat] = city.loc.coordinates;
  return { n: city.today, ...(state ? { s: state } : {}), c: countries[city.country]?.name ?? city.country, cc: city.country, lat, lon, p: city.population };
}

/**
 * Two lists by row. `names` counts like a name of today: nobody else on the list
 * has it, or the list itself called the city so until 2027 ("Odessa"). `shared`
 * is what another city on the list is called today ("Salisbury" for Harare).
 */
function splitOtherNames(cities) {
  const todaysNames = new Set(cities.map((city) => foldPlaceText(city.today)));
  const isShared = (city, name) => todaysNames.has(foldPlaceText(name)) && foldPlaceText(name) !== foldPlaceText(city.name);
  const shared = cities.map((city, row) => [row, city.others.filter((name) => isShared(city, name)).join('|')]);
  return {
    names: cities.map((city) => city.others.filter((name) => !isShared(city, name)).join('|')),
    shared: Object.fromEntries(shared.filter(([, names]) => names !== '')),
  };
}

/** The list's rows, and the names its cities have in other languages or had before. */
export function buildCityData() {
  const states = new Map(readColumns('geonames-admin1CodesASCII.txt').map(([code, name]) => [code, name]));
  const names = readCityNames();
  const cities = bundledCities().map((city) => {
    const { today, others, state } = names.get(city.cityId) ?? { today: city.name, others: [] };
    return { ...city, today, adminCode: state ?? city.adminCode, others: distinctNames([...others, city.name], today) };
  });
  return { rows: cities.map((city) => toRow(city, states)), otherNames: splitOtherNames(cities) };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const data = buildCityData();
  // For regeneration and tests. The app fetches the public JSON files instead of importing this.
  writeFileSync(resolve(webRoot, 'src/data/cities.min.json'), JSON.stringify(data.rows));
  process.stdout.write(writeCityFiles(data));
}
