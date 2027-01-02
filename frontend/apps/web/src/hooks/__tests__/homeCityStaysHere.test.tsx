/**
 * Where the person lives now stays on this device (legal.json). The real chat runs here: the thread
 * hook, the turn with its tools and answer check, and the rolling summary. Only the AI, the chart
 * engine and the disk are stand-ins. The stand-in AI writes down every request, and none of them may
 * name the city, its state or country, its coordinates or a time zone.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import type { SiderealChart } from '@almamesh/browser/types';
import { applyChatSettings, hydrateLlmSettings, resolveProviderConfig } from '@almamesh/llm';
import type { ProcessedBirthData } from '@almamesh/shared-types';
import { getCurrentPlace, useChatStore, useProfilesStore, type CurrentPlace, type DeletionTombstones } from '@almamesh/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/storeSaved', () => ({ waitForStoreSaved: vi.fn(async () => undefined) }));

import { __resetMemoryForTest, __setMemoryForTest } from '../../lib/chatMemory';
import { generateProviderChatSummary } from '../../lib/chatSummaryProvider';
import { runChatTurn } from '../../lib/chatTurn';
import { installCityTestDatabase } from '../../lib/geo/__tests__/cityTestDb';
import { lexicalChatMemory } from '../../lib/lexicalChatMemory';
import { periodReadingFixture } from '../../lib/__tests__/periodReadingFixtures';
import { CHART } from '../../lib/__tests__/timingFixtures';
import type { ChartEngineContextValue } from '../../providers/chartEngineContext';
import { readPeriodArgs, stubCallFor, toolCallSse, type StubToolCall } from '../../test/stubAnswer';
import { useChatThread, type ChatStreamInput } from '../useChatThread';

installCityTestDatabase();

const PROFILE = 'p1';
const HOME: CurrentPlace = { label: 'Curitiba, Paraná, Brazil', timezone: 'America/Sao_Paulo', latitude: -25.42778, longitude: -49.27306 };
const BIRTH = {
  birth_datetime_utc: '1990-01-15T06:30:00Z',
  birth_datetime_local: '1990-01-15T12:00:00',
  birth_location_details: { city: 'Delhi', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata' },
} as unknown as ProcessedBirthData;
const DAY_CHART = { ...CHART, period_reading: periodReadingFixture('delhi-2019-09-15-day') } as unknown as SiderealChart;
const MARK = { sign: 'taurus', nakshatra: 'Rohini', tithi: 3, paksha: 'shukla' } as const;
const NOTHING_DELETED = { profileIds: [], threadIds: [], restoreInProgress: false, activeEpoch: 0, restoreEpoch: 0 } as unknown as DeletionTombstones;

/** One call for every tool the chat can offer, asking for home wherever a tool takes a place. */
const A_CALL_FOR: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  read_period: readPeriodArgs('2019-09-15', { place: 'home', time: '09:00' }),
  set_current_location: { place: 'home' },
  read_varga: { division: 'D9', focus_planets: null },
  find_best_windows: { domain: 'career', months: 6 },
  read_mesh_member: { relationship: 'spouse', member_index: null },
  remember_fact: { fact: 'Works as a nurse', category: 'career' },
  travel: { to: '2019-05', place: 'home' },
};
/** A question that makes the chat offer all of them. */
const ASKS_FOR_EVERY_TOOL =
  'Remember that I work as a nurse. What are the best windows for my career and for my husband this week in my current city, and what does my D9 navamsa say?';
/** What the AI wrote while earlier versions told it the city; long enough that a few answers need a summary. */
const OLD_PROSE = `In Curitiba the Moon favours steady work. ${'Keep a simple routine and rest well. '.repeat(100)}`;

/** What would tell the AI where the person lives. No time zone name has a reason to be sent, so any counts. */
const GIVEAWAYS: Readonly<Record<string, RegExp>> = {
  city: /curitiba/i,
  state: /paran[aá]/i,
  country: /brazil/i,
  coordinates: /25\.42|49\.27/,
  'time zone': /\b(?:Africa|America|Asia|Atlantic|Australia|Europe|Indian|Pacific)\/\w+/,
};

interface RequestBody {
  readonly messages: readonly { readonly role: string; readonly content?: string | null; readonly tool_calls?: unknown }[];
  readonly tools?: readonly { readonly function: { readonly name: string } }[];
}

const wordsOf = (request: RequestBody): string => request.messages.map((message) => message.content ?? '').join('\n');
const offered = (request: RequestBody): string[] => (request.tools ?? []).map((tool) => tool.function.name);

/** Every giveaway in the requests: which request, whose words, and the text around it. */
function giveawaysIn(requests: readonly RequestBody[]): string[] {
  return requests.flatMap((request, index) => request.messages.flatMap((message) => Object.entries(GIVEAWAYS).flatMap(([what, pattern]) => {
    const text = `${message.content ?? ''} ${JSON.stringify(message.tool_calls ?? '')}`;
    const at = text.search(pattern);
    return at < 0 ? [] : [`request ${index + 1}, ${message.role}: ${what} in "${text.slice(Math.max(0, at - 40), at + 40)}"`];
  })));
}

const sse = (call: StubToolCall, id: string) => new Response(toolCallSse(call, id), { headers: { 'content-type': 'text/event-stream' } });
const completion = (content: string) => new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }), { headers: { 'content-type': 'application/json' } });

/** Reads 15 September 2019 at home, then answers from that reading. */
const readThenAnswer = (request: RequestBody): StubToolCall =>
  stubCallFor(request as Parameters<typeof stubCallFor>[0], readPeriodArgs('2019-09-15'), OLD_PROSE);

/**
 * The AI as earlier versions of the app left it: told the city, so its answers and its summary name
 * it. It writes down every request; `reply` gives its call for each request of a chat turn.
 */
function standInAi(reply: (request: RequestBody) => StubToolCall = readThenAnswer): RequestBody[] {
  const requests: RequestBody[] = [];
  vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init?: RequestInit) => {
    if (typeof init?.body !== 'string') return new Response('{}', { status: 404 });
    const request = JSON.parse(init.body) as RequestBody;
    requests.push(request);
    if (request.tools) return sse(reply(request), `c${requests.length}`);
    return completion(JSON.stringify({ items: [{ text: 'Lives in Curitiba and works as a nurse.', source_message_ids: ['s1'] }], open_questions: ['Will work in Paraná get easier?'] }));
  }));
  return requests;
}

function engine(): ChartEngineContextValue {
  const computeMoonWindow = vi.fn(async () => ({ at_place: { at_start: MARK, at_end: MARK }, event: { lagna_sign: 'leo', moon: MARK } }));
  const runtime = { computePredictive: vi.fn(), computeMoonWindow };
  return { engine: runtime, startBootstrap: vi.fn(), whenReady: vi.fn(async () => runtime) } as unknown as ChartEngineContextValue;
}

/** The page's own wiring (Dashboard.tsx handleAsk), on a chart of fixtures. */
async function ask(input: ChatStreamInput): Promise<string> {
  const currentPlace = getCurrentPlace(useProfilesStore.getState().profiles[PROFILE]);
  let answer = '';
  for await (const snapshot of runChatTurn({
    config: resolveProviderConfig(applyChatSettings({})),
    chart: CHART, chartAsOf: { basis: 'chart', instant: new Date('2025-01-01T00:00:00Z') }, profileKey: PROFILE, birth: BIRTH, engine: engine(),
    question: input.question, mode: 'layman', language: 'en', history: input.history, retrievedContext: input.retrievedContext,
    ...(input.asOf ? { asOf: input.asOf } : {}), ...(currentPlace ? { currentPlace } : {}),
    signal: input.signal, now: new Date('2026-12-08T20:00:00.000Z'), labels: { deciding: 'd', answering: 'a', complete: 'c' },
    ...(input.onTravel ? { onTravel: input.onTravel } : {}), ...(input.onTravelOffer ? { onTravelOffer: input.onTravelOffer } : {}),
    ...(input.onToolCall ? { onToolCall: input.onToolCall } : {}),
    seams: { viewerZone: () => HOME.timezone, periodSkyAllowed: true, loadPeriodChart: async () => DAY_CHART, loadCurrentChart: async () => DAY_CHART },
  })) answer = snapshot;
  return answer;
}

function openChat() {
  const { result } = renderHook(() => useChatThread(PROFILE, null, generateProviderChatSummary));
  return {
    say: (question: string) => act(() => result.current.submit(question, ask)),
    tripTo: (place: CurrentPlace) => act(() => result.current.pin({ start: '2019-09-01', end: '2019-09-30', granularity: 'month', place })),
    messages: () => result.current.messages,
    threadId: () => result.current.threadId ?? '',
  };
}

beforeEach(() => {
  hydrateLlmSettings(JSON.stringify({ apiBase: 'http://localhost:11434/v1', model: 'm', engine: 'openai-http', privacyMode: 'local_only', chatContextTokens: 1_000_000 }));
  useChatStore.setState({ threads: {}, messages: {}, summaries: {} });
  useProfilesStore.setState({
    activeProfileId: PROFILE,
    profiles: { [PROFILE]: { id: PROFILE, name: 'Asha', createdAt: '2026-01-01T00:00:00.000Z', currentPlace: HOME } },
  } as unknown as Parameters<typeof useProfilesStore.setState>[0]);
  const byWords = async (query: string, profileId: string) => lexicalChatMemory(query, profileId, 5, useChatStore.getState(), useProfilesStore.getState().profiles, NOTHING_DELETED);
  __setMemoryForTest({ retrieve: byWords, indexMessage: vi.fn(), deleteForProfile: vi.fn(), deleteForThread: vi.fn(), clear: vi.fn() });
});
afterEach(() => {
  vi.unstubAllGlobals();
  hydrateLlmSettings(null);
  useChatStore.setState({ threads: {}, messages: {}, summaries: {} });
  useProfilesStore.setState({ profiles: {}, activeProfileId: null });
  __resetMemoryForTest();
});

describe('where the person lives now stays on this device', () => {
  it('no tool the chat can offer tells the AI, and the saved answer still names the city for the person', async () => {
    const called = new Set<string>();
    const requests = standInAi((request) => {
      const next = offered(request).find((name) => name !== 'answer' && !called.has(name));
      if (!next) return readThenAnswer(request);
      const args = A_CALL_FOR[next];
      if (!args) throw new Error(`The chat offers a tool this test does not call: ${next}. Add a call for it.`);
      called.add(next);
      return { name: next, args };
    });
    const chat = openChat();
    await chat.say(ASKS_FOR_EVERY_TOOL);

    expect([...called].sort()).toEqual(Object.keys(A_CALL_FOR).sort());
    expect(giveawaysIn(requests)).toEqual([]);
    const answer = chat.messages().at(-1);
    expect(answer?.content).toContain('September 15, 2019 in Curitiba, Paraná, Brazil');
    expect(JSON.stringify(answer?.parts)).toContain('"place":{"label":"Curitiba, Paraná, Brazil","timezone":"America/Sao_Paulo"}');
  });

  it('a saved chat that goes on does not tell it: old answers, tool notes, saved notes, the summary', async () => {
    const requests = standInAi();
    useProfilesStore.getState().addProfileMemoryFact(PROFILE, { text: 'Moved to Curitiba in 2024', category: 'life' });
    const chat = openChat();
    for (let turn = 1; turn <= 7; turn += 1) await chat.say(`Question ${turn}: how was 15 September 2019?`);
    await waitFor(() => expect(useChatStore.getState().getSummary(chat.threadId())?.items[0]?.text).toContain('Curitiba'));
    await chat.say('And what should I watch?');

    const last = wordsOf(requests.at(-1)!);
    for (const carried of ['Keep a simple routine', 'Facts gathered by tools', 'Moved to', 'works as a nurse', 'Will work in']) expect(last).toContain(carried);
    expect(requests.some((request) => !request.tools && wordsOf(request).includes('You compact an existing conversation'))).toBe(true);
    expect(giveawaysIn(requests)).toEqual([]);
  });

  it('what the person wrote in another chat comes back without it', async () => {
    const requests = standInAi();
    const store = useChatStore.getState();
    store.appendMessage(store.ensureThread(PROFILE), 'user', 'i live in curitiba, brazil and grow an orchard');
    const chat = openChat();
    await chat.tripTo({ label: 'Vadodara, India', timezone: 'Asia/Kolkata', latitude: 22.3072, longitude: 73.1812 });
    await chat.say('What did I say about my orchard?');

    expect(wordsOf(requests[0]!)).toContain('and grow an orchard');
    expect(wordsOf(requests[0]!)).not.toMatch(/curitiba|brazil/i);
  });

  it('an answer that names the wrong place is sent back without the right one', async () => {
    let answers = 0;
    const requests = standInAi((request) => {
      const call = readThenAnswer(request);
      if (call.name !== 'answer') return call;
      answers += 1;
      return answers === 1 ? { name: 'answer', args: { ...call.args, place: 'Lisbon', opening: 'A steady day.' } } : call;
    });
    const chat = openChat();
    await chat.say('How was 15 September 2019?');

    expect(answers).toBe(2);
    expect(wordsOf(requests.at(-1)!)).toContain('set place to null');
    expect(giveawaysIn(requests)).toEqual([]);
    expect(chat.messages().at(-1)?.content).toContain('September 15, 2019 in Curitiba, Paraná, Brazil');
  });

  it.each([
    ['moved to another city', { label: 'Lisbon, Lisbon, Portugal', timezone: 'Europe/Lisbon', latitude: 38.71667, longitude: -9.13333 }],
    ['cleared it', undefined],
  ])('a person who %s: the old home in saved answers stays here too', async (_what, place) => {
    const requests = standInAi();
    const chat = openChat();
    await chat.say('How was 15 September 2019?');
    useProfilesStore.getState().setCurrentPlace(PROFILE, place);
    const before = requests.length;
    await chat.say('And what should I watch?');

    expect(wordsOf(requests[before]!)).toContain('Keep a simple routine');
    expect(giveawaysIn(requests.slice(before))).toEqual([]);
    expect(requests.slice(before).map(wordsOf).join()).not.toMatch(/lisbon|portugal/i);
  });

  it.each([
    ['as Settings names it', HOME],
    ['as another list names it, a few kilometres off', { ...HOME, label: 'Curitiba, Brazil', latitude: -25.44, longitude: -49.29 }],
  ])('a trip to the home city (%s) does not tell it either', async (_what, place) => {
    const requests = standInAi();
    const chat = openChat();
    await chat.tripTo(place);
    await chat.say('How was it?');
    await chat.say('And what should I watch?');

    expect(giveawaysIn(requests)).toEqual([]);
    expect(chat.messages().at(-1)?.content).toContain('in Curitiba');
  });

  it("a trip somewhere else tells it that place, and only that one", async () => {
    const vadodara = { label: 'Vadodara, India', timezone: 'Asia/Kolkata', latitude: 22.3072, longitude: 73.1812 };
    let reads = 0;
    const requests = standInAi((request) => {
      reads += 1;
      return reads === 1 ? { name: 'read_period', args: readPeriodArgs('2019-09-15', { place: 'home' }) } : reads === 2 ? { name: 'read_period', args: readPeriodArgs('2019-09') } : readThenAnswer(request);
    });
    const chat = openChat();
    await chat.tripTo(vadodara);
    await chat.say('How was it there, and how was it at home?');

    const last = wordsOf(requests.at(-1)!);
    expect(last).toContain('when the user lived in Vadodara, India (Asia/Kolkata)');
    expect(last).toContain('"place":{"label":"Vadodara, India","timezone":"Asia/Kolkata"}');
    expect(last).not.toMatch(/curitiba|paran[aá]|brazil|America\/Sao_Paulo/i);
  });

  it('what the person types goes as they typed it', async () => {
    const typed = 'I have lived in Curitiba since March.';
    const requests = standInAi();
    const chat = openChat();
    await chat.say(`${typed} How was 15 September 2019?`);
    await chat.say('And what should I watch?');

    for (const request of requests) expect(wordsOf(request)).toContain(typed);
    const rest = requests.map((request) => ({ ...request, messages: request.messages.map((message) => ({ ...message, content: message.content?.replaceAll(typed, '') })) }));
    expect(giveawaysIn(rest)).toEqual([]);
  });
});
