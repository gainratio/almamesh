import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterAll, beforeAll } from 'vitest';
import { openNodeSqlDatabase } from '@gainratio/browser/sql/node';
import manifest from '../../../../public/cities/manifest.json';
import { __setDerivedDbForTest, migrateDerivedDb, type SqlDatabase } from '../../derivedDb';
import { ensureCitiesImported } from '../citySql';
import type { CityRow } from '../cityMatch';
import { otherNames } from '../otherNames';

const readCityFile = async (name: string) => JSON.parse(await readFile(resolve(__dirname, '../../../../public/cities', name), 'utf8'));

/** Exercise the production SQL implementation without browser Workers or HTTP. */
export function installCityTestDatabase(): void {
  let db: SqlDatabase;
  beforeAll(async () => {
    db = await openNodeSqlDatabase({ name: `geo-fixture-${Math.random()}` });
    await migrateDerivedDb(db);
    await ensureCitiesImported(db, async () => ({
      version: manifest.version,
      rows: manifest.rows,
      parts: Array.from({ length: manifest.parts }, (_, index) => (): Promise<CityRow[]> => readCityFile(`cities-part-${String(index).padStart(2, '0')}.json`)),
    }));
    await otherNames(() => readCityFile('other-names.json'));
    __setDerivedDbForTest(db);
  });
  afterAll(async () => {
    __setDerivedDbForTest(undefined);
    await db?.close();
  });
}
