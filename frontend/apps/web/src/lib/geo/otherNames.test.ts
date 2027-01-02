/** The file of old and foreign names is an extra: a search works without it. */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubRecordedFetch } from './__tests__/recordedFetch';

const NAMES_URL = '/cities/other-names.json';
const BOMBAY_NEW_YORK = 'Bombay, New York, United States';
const MUMBAI = 'Mumbai (Bombay), Maharashtra, India';

let fetchMock: ReturnType<typeof stubRecordedFetch>;
let warn: ReturnType<typeof vi.spyOn>;

/** A fresh visit: the names are read once per page load. */
async function firstAnswer(search: typeof import('./cityLookup').searchCities, typed = 'Bombay'): Promise<string | undefined> {
  return (await search(typed, 6, { language: 'en' }))[0]?.displayName;
}
const requestsFor = (url: string): number => fetchMock.mock.calls.filter(([asked]) => asked === url).length;
const answerNamesOnce = (answer: () => Promise<Response>): void => {
  const respond = fetchMock.getMockImplementation()!;
  let answered = false;
  fetchMock.mockImplementation((url, init) => {
    if (url !== NAMES_URL || answered) return respond(url, init);
    answered = true;
    return answer();
  });
};

beforeEach(() => {
  vi.resetModules();
  fetchMock = stubRecordedFetch();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the file of other names', () => {
  it('is read once, however many searches follow', async () => {
    const { searchCities } = await import('./cityLookup');
    expect(await firstAnswer(searchCities)).toBe(MUMBAI);
    expect(await firstAnswer(searchCities, 'Madras')).toBe('Chennai (Madras), Tamil Nadu, India');
    expect(requestsFor(NAMES_URL)).toBe(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each([
    ['is missing', async () => new Response('missing', { status: 404 })],
    ['cannot be reached', async () => Promise.reject(new TypeError('Load failed'))],
    ['belongs to another version', async () => new Response((await readFile(resolve(__dirname, '../../../public/cities/other-names.json'), 'utf8')).replace('Bombay', 'Bombai'))],
  ])('when it %s, the geocoder still answers, and the next search finds Mumbai', async (_case, answer) => {
    answerNamesOnce(answer);
    const { searchCities } = await import('./cityLookup');
    expect(await firstAnswer(searchCities)).toBe(BOMBAY_NEW_YORK);
    expect(warn.mock.calls).toEqual([['[almamesh:warn:geo.other_names_failed]']]);
    expect(await firstAnswer(searchCities)).toBe(MUMBAI);
  });

  it('when a city\'s own file cannot be read, the geocoder still answers', async () => {
    const respond = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((url, init) => (url.includes('cities-part-') ? Promise.reject(new TypeError('Load failed')) : respond(url, init)));
    const { searchCities } = await import('./cityLookup');
    expect(await firstAnswer(searchCities)).toBe(BOMBAY_NEW_YORK);
    expect(warn.mock.calls).toEqual([['[almamesh:warn:geo.other_names_failed]']]);
  });

  it('may take as long as the geocoder, then the search goes on without it', async () => {
    const deadline = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(deadline.signal);
    const respond = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation((url, init) => {
      if (url !== NAMES_URL) return respond(url, init);
      return new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('too slow', 'TimeoutError'))));
    });
    const { searchCities } = await import('./cityLookup');
    const answer = firstAnswer(searchCities);
    await vi.waitFor(() => expect(requestsFor(NAMES_URL)).toBe(1));
    deadline.abort();
    expect(await answer).toBe(BOMBAY_NEW_YORK);
    expect(timeout).toHaveBeenCalledWith(3500);
  });
});
