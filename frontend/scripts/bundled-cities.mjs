/** The cities of the bundled list, most populous first: the `all-the-cities` package (GeoNames, 2019). */
import { createRequire } from 'node:module';
import { LISTED_POPULATION } from '../apps/web/src/lib/geo/cityMatch.ts';

// bun hoists the web app's build-time packages into its own node_modules.
const require = createRequire(new URL('../apps/web/package.json', import.meta.url));

export function bundledCities() {
  return require('all-the-cities')
    .filter((city) => city.population > LISTED_POPULATION)
    .sort((a, b) => b.population - a.population);
}
