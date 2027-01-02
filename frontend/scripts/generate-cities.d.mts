import type { CityRow } from '../apps/web/src/lib/geo/cityMatch';
import type { OtherNamesFile } from '../apps/web/src/lib/geo/otherNames';

export function buildCityData(): { rows: CityRow[]; otherNames: OtherNamesFile };
