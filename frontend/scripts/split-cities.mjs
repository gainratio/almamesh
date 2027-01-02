/** Write the city list as fetchable JSON batches, and its cities' other names; never JS modules. */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../apps/web');
const CITY_PART_ROWS = 1000;

const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const compressedKb = (texts) => Math.round(texts.reduce((sum, text) => sum + gzipSync(text, { level: 9 }).length, 0) / 1000);

/** Returns a one-line summary with the download sizes. */
export function writeCityFiles({ rows, otherNames }) {
  const target = resolve(webRoot, 'public/cities');
  mkdirSync(target, { recursive: true });
  for (const name of readdirSync(target)) rmSync(resolve(target, name));
  const parts = [];
  for (let start = 0; start < rows.length; start += CITY_PART_ROWS) {
    parts.push(JSON.stringify(rows.slice(start, start + CITY_PART_ROWS)));
  }
  parts.forEach((json, index) => writeFileSync(resolve(target, `cities-part-${String(index).padStart(2, '0')}.json`), json));
  const names = JSON.stringify(otherNames);
  writeFileSync(resolve(target, 'other-names.json'), names);
  const manifest = `${JSON.stringify({
    version: sha256(parts.join('')),
    rows: rows.length,
    parts: parts.length,
    partHashes: parts.map(sha256),
    otherNamesHash: sha256(names),
  })}\n`;
  writeFileSync(resolve(target, 'manifest.json'), manifest);
  // Only this small index of hashes is part of the JS module graph.
  writeFileSync(resolve(webRoot, 'src/data/cities.manifest.json'), manifest);
  return `Wrote ${rows.length} cities in ${parts.length} batches (${compressedKb(parts)} kB compressed) and their other names (${compressedKb([names])} kB)\n`;
}
