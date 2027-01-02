import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { vi, type Mock } from 'vitest';
import recorded from './openMeteo.recorded.json';

const PUBLIC_DIR = resolve(__dirname, '../../../../public');

/** Open-Meteo's answers as received on 2027-01-01, by the exact request the birthplace box sends. */
const ANSWERS = new Map<string, unknown>(recorded.map(({ url, answer }) => [url, answer]));

async function respond(url: string, _init?: RequestInit): Promise<Response> {
  if (url.startsWith('/cities/')) return new Response(await readFile(resolve(PUBLIC_DIR, url.slice(1)), 'utf8'));
  const answer = ANSWERS.get(url);
  if (!answer) throw new Error(`Not recorded: ${url}`);
  return Response.json(answer);
}

/** Serve this app's own city files from disk and the geocoder from the recording. */
export function stubRecordedFetch(): Mock<typeof respond> {
  const fetchMock = vi.fn(respond);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
