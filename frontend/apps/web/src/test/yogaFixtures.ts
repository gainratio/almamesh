/**
 * Real yogas from the engine, for tests. `GOLDEN` is what the current engine gives
 * for seven births; `SAVED` are charts kept from an older engine, before a yoga had
 * a key, a nature or facts.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { SiderealChart, YogaData } from '@almamesh/browser/types';

const REPO = resolve(__dirname, '../../../../..');

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(resolve(REPO, path), 'utf8'));
}

/** Everything the engine can find, from `testdata/yoga-catalog.json`. */
export interface CatalogYoga {
  readonly key: string;
  readonly name: string;
  readonly nature: NonNullable<YogaData['nature']>;
  readonly effects: string;
  readonly weakeners: readonly {
    readonly rule: string;
    readonly effect: string;
    readonly source: string;
  }[];
}

interface Catalog {
  readonly version: number;
  readonly yogas: readonly CatalogYoga[];
}

export const CATALOG = readJson('testdata/yoga-catalog.json') as Catalog;

export const GOLDEN = readJson(
  'backend/tests/fixtures/chart_golden_de421.json',
) as Readonly<Record<string, SiderealChart>>;

export const SAVED: readonly SiderealChart[] = ['bengaluru-1988', 'saopaulo-1995', 'tokyo-1990'].map(
  (name) => readJson(`frontend/packages/llm/bench/fixtures/chart-${name}.json`) as SiderealChart,
);

/** The first yoga with this key in the golden chart of that birth. */
export function goldenYoga(birth: string, key: string): YogaData {
  const yoga = GOLDEN[birth]?.yogas.find((candidate) => candidate.key === key);
  if (!yoga) throw new Error(`no ${key} in the golden chart of ${birth}`);
  return yoga;
}
