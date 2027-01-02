/**
 * No request to the AI names the birth date (legal.json). The engine writes it into the chart of
 * everybody whose planet period began on the day they were born, as that period's start. So every
 * request the app can send is sent here for three such people (made up, the engine's own output).
 * The stand-in AI writes down each one, and none may name the day, the month or the time of birth,
 * however it is written.
 */
import type { SiderealChart } from '@almamesh/browser/types';
import * as llm from '@almamesh/llm';
import type { ChatSummaryPlan, MeshEdgeContext, ProviderConfig } from '@almamesh/llm';
import type { ProcessedBirthData } from '@almamesh/shared-types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import chartGolden from '../../../../../../backend/tests/fixtures/chart_golden_de421.json';
import meshGolden from '../../../../../../backend/tests/fixtures/mesh_golden_de421.json';
import predictiveGolden from '../../../../../../backend/tests/fixtures/predictive_golden_de421.json';
import sinceBirthGolden from '../../../../../../backend/tests/fixtures/running_since_birth_golden_de421.json';
import { generateProviderChatSummary } from '../../lib/chatSummaryProvider';
import { runChatTurn } from '../../lib/chatTurn';
import { installCityTestDatabase } from '../../lib/geo/__tests__/cityTestDb';
import type { ChartEngineContextValue } from '../../providers/chartEngineContext';
import { readPeriodArgs, stubCallFor, toolCallSse } from '../../test/stubAnswer';
import { fetchEvidenceAnnotationsOutcome } from '../evidenceAnnotations';

installCityTestDatabase();

const PEOPLE = {
  'five years old, still in the first period': '2019-11-09T17:45:00+00:00',
  'whose first period ended on the day of birth': '2016-01-06T01:56:00+00:00',
  'three weeks old': '2024-12-12T09:10:00+00:00',
} as const;
type Birth = (typeof PEOPLE)[keyof typeof PEOPLE];

/** The rest of the chart is this person's. Their birth date may not go out either. */
const DELHI = '1990-01-15T12:00:00+00:00';
/** Two other people, and their relationship as the engine saved it. */
const FRIENDS = ['2010-06-21T18:00:00+00:00', '2019-11-09T17:45:00+00:00'] as const;
const EDGE = (meshGolden as unknown as Record<string, MeshEdgeContext>)[`${FRIENDS.join('|')}|friend`]!;

const AI: ProviderConfig = { engine: 'openai-http', model: 'm', privacyMode: 'local_only', baseUrl: 'http://localhost:11434/v1', apiKey: 'test' };
/** "Today" in every time zone: the AI is told this date, and it is not the month of anybody's birth. */
const TODAY = new Date('2025-01-02T12:00:00Z');
const AS_OF = { basis: 'chart', instant: TODAY } as const;

const chartOf = (birth: Birth): SiderealChart => ({
  ...(chartGolden as Record<string, unknown>)[DELHI] as SiderealChart,
  ...(predictiveGolden as Record<string, unknown>)[DELHI] as Partial<SiderealChart>,
  ...sinceBirthGolden[birth] as unknown as Partial<SiderealChart>,
});

/** The instant as a clock in Tokyo shows it (nine hours ahead, no summer time). */
const inTokyo = (birth: string): string => new Date(Date.parse(birth) + 9 * 3_600_000).toISOString();

/** Every way the month of `instant` can be written, with a day or without. */
function writtenMonth(instant: string): RegExp {
  const [year = '', month = '', day = ''] = instant.slice(0, 10).split('-');
  const names = ['en', 'es', 'pt', 'hi'].flatMap((language) => (['long', 'short'] as const).map((width) =>
    new Intl.DateTimeFormat(language, { month: width, timeZone: 'UTC' }).format(new Date(instant)).replace(/\.$/, '')));
  const number = (text: string) => `0?${Number(text)}`;
  return new RegExp([
    `(?<![\\d.])${year}[-‐-―/.]?${month}(?!\\d{3})`,
    `(?<!\\d)(?:${number(day)}[-/.])?${number(month)}[-/.](?:${number(day)}[-/.])?${year}(?!\\d)`,
    `(?:${names.join('|')})\\P{N}{0,8}(?:${number(day)}\\P{N}{1,8})?${year}`,
  ].join('|'), 'iu');
}

const giveawaysOf = (birth: string): Readonly<Record<string, RegExp>> => ({
  [`the birth month of ${birth}`]: writtenMonth(birth),
  [`the birth month of ${birth} in Tokyo`]: writtenMonth(inTokyo(birth)),
  [`the birth time of ${birth}`]: new RegExp(`\\b(?:${birth.slice(11, 16)}|${inTokyo(birth).slice(11, 16)})\\b`),
});

/** Every giveaway in the requests, with the text around it. */
function giveawaysIn(requests: readonly string[], births: readonly string[]): string[] {
  const looked = births.flatMap((birth) => Object.entries(giveawaysOf(birth)));
  return requests.flatMap((request, index) => looked.flatMap(([what, pattern]) => {
    const at = request.search(pattern);
    return at < 0 ? [] : [`request ${index + 1}: ${what} in "${request.slice(Math.max(0, at - 60), at + 40)}"`];
  }));
}

interface RequestBody {
  readonly stream?: boolean;
  readonly messages: readonly { readonly role: string; readonly content?: string | null }[];
  readonly tools?: readonly { readonly function: { readonly name: string } }[];
}

/** One call for every tool the chat can offer, asking for as many dates as it can give. */
const A_CALL_FOR: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  read_period: readPeriodArgs('2025-01-01', { end: '2025-01-07', focus: 'dashas' }),
  set_current_location: { place: 'home' },
  read_varga: { division: 'D9', focus_planets: null },
  find_best_windows: { domain: 'career', months: 6 },
  read_mesh_member: { relationship: 'spouse', member_index: null },
  remember_fact: { fact: 'Learns to swim', category: 'life' },
  travel: { to: '2025-03', place: 'home' },
};
/** A question that makes the chat offer all of them. */
const ASKS_FOR_EVERY_TOOL =
  'Remember that I learn to swim. What are the best windows for my career and for my husband this week in my current city, and what does my D9 navamsa say?';

const eventStream = (data: string) => new Response(data, { headers: { 'content-type': 'text/event-stream' } });
const answerWith = (content: string, { stream }: RequestBody) => (stream
  ? eventStream(`data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\ndata: [DONE]\n\n`)
  : new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }), { headers: { 'content-type': 'application/json' } }));

/** Writes down every request. In a chat it calls each tool once, then answers; elsewhere it says `content`. */
function standInAi(content = '{}'): string[] {
  const requests: string[] = [];
  const called = new Set<string>();
  vi.stubGlobal('fetch', vi.fn(async (_url: unknown, init?: RequestInit) => {
    if (typeof init?.body !== 'string') return new Response('{}', { status: 404 });
    const request = JSON.parse(init.body) as RequestBody;
    requests.push(request.messages.map((message) => JSON.stringify(message).replaceAll('\\"', '"')).join('\n'));
    if (!request.tools) return answerWith(content, request);
    const next = request.tools.map((tool) => tool.function.name).find((name) => name !== 'answer' && !called.has(name));
    const args = next ? A_CALL_FOR[next] : undefined;
    if (next && !args) throw new Error(`The chat offers a tool this test does not call: ${next}. Add a call for it.`);
    if (next) called.add(next);
    return eventStream(toolCallSse(next && args ? { name: next, args } : stubCallFor(request as Parameters<typeof stubCallFor>[0], A_CALL_FOR.read_period!), `c${requests.length}`));
  }));
  return requests;
}

/** Runs a request to its end. "{}" is no reading, so the app reports an error there; only what was sent counts. */
async function sent(events: AsyncIterable<unknown>): Promise<void> {
  try {
    for await (const _event of events) { /* only what was sent counts */ }
  } catch (error) {
    if (!(error instanceof llm.LlmRequestError)) throw error;
  }
}

function engine(): ChartEngineContextValue {
  const runtime = { computePredictive: vi.fn(), computeMoonWindow: vi.fn(async () => ({})) };
  return { engine: runtime, startBootstrap: vi.fn(), whenReady: vi.fn(async () => runtime) } as unknown as ChartEngineContextValue;
}

function chatTurn(birth: Birth): AsyncGenerator<string> {
  const chart = chartOf(birth);
  return runChatTurn({
    config: AI, chart, chartAsOf: AS_OF, profileKey: 'p1', engine: engine(),
    birth: {
      birth_datetime_utc: birth, birth_datetime_local: inTokyo(birth).slice(0, 19),
      birth_location_details: { city: 'Tokyo', latitude: 35.6895, longitude: 139.6917, timezone: 'Asia/Tokyo' },
    } as unknown as ProcessedBirthData,
    question: ASKS_FOR_EVERY_TOOL, mode: 'layman', language: 'en', history: [], retrievedContext: [],
    signal: new AbortController().signal, now: TODAY, labels: { deciding: 'd', answering: 'a', complete: 'c' }, onTravel: vi.fn(),
    seams: { viewerZone: () => 'Asia/Tokyo', periodSkyAllowed: true, loadPeriodChart: async () => chart, loadCurrentChart: async () => chart },
  });
}

/** The first messages of a long chat, to be summed up. */
const SUMMARY_PLAN = {
  thread_id: 't1', profile_id: 'p1', source_message_ids: ['m1'], source_hash: '0'.repeat(64),
  messages_to_summarize: [{ id: 'm1', thread_id: 't1', role: 'user', content: 'Which period am I in?', created_at: '2025-01-01T00:00:00.000Z' }],
} as unknown as ChatSummaryPlan;

const reading = (birth: Birth) => ({ chart: chartOf(birth), asOf: AS_OF, config: AI });

/** Everything the app can ask the AI about a person, by the function of the AI package that sends it. */
const REQUESTS: Readonly<Record<string, (birth: Birth) => Promise<unknown>>> = {
  streamNatalInterpretation: (birth) => sent(llm.streamNatalInterpretation(reading(birth))),
  regenerateNatalSection: (birth) => llm.regenerateNatalSection('core', reading(birth)).catch(() => undefined),
  streamCurrentTimeline: (birth) => sent(llm.streamCurrentTimeline(reading(birth))),
  streamReportTimeline: (birth) => sent(llm.streamReportTimeline(reading(birth))),
  streamStructuredInterpretation: (birth) => sent(llm.streamStructuredInterpretation(reading(birth))),
  streamChartInterpretation: (birth) => sent(llm.streamChartInterpretation(reading(birth))),
  streamChartChat: (birth) => sent(llm.streamChartChat({ ...reading(birth), question: 'Which period am I in, and since when?' })),
  requestEvidenceAnnotations: (birth) => fetchEvidenceAnnotationsOutcome({ ...reading(birth), language: 'en', signal: new AbortController().signal, timeZone: 'Asia/Tokyo' }),
  streamMeshReading: () => sent(llm.streamMeshReading({ edge: EDGE, config: AI })),
  streamRectificationInterview: () => sent(llm.streamRectificationInterview({
    history: [{ role: 'user', content: 'We moved house in 2021.' }], state: [{ date: '2021-04-10', category: 'relocation', precision: 'month' }], config: AI,
  })),
  gatherEventsFromTurn: () => llm.gatherEventsFromTurn('We moved house in 2021.', AI),
  structureLifeEvents: () => llm.structureLifeEvents('We moved house in 2021.', AI),
  generateChatSummaryDraft: () => generateProviderChatSummary(SUMMARY_PLAN).catch(() => undefined),
  'the chat with its tools': (birth) => sent(chatTurn(birth)),
};

beforeEach(() => {
  llm.hydrateLlmSettings(JSON.stringify({ apiBase: AI.baseUrl, model: 'm', engine: AI.engine, privacyMode: AI.privacyMode, chatContextTokens: 1_000_000 }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  llm.hydrateLlmSettings(null);
});

describe('the birth date stays on this device', () => {
  describe.each(Object.entries(PEOPLE))('a child %s', (_who, birth) => {
    it("the device's own chart names it", () => {
      expect(JSON.stringify(chartOf(birth))).toMatch(writtenMonth(birth));
    });

    it.each(Object.keys(REQUESTS))('%s does not tell the AI', async (name) => {
      const lord = chartOf(birth).dashas.current_maha?.lord;
      // A note with a wrong day in it: the app sends it back to be corrected.
      const requests = standInAi(JSON.stringify({ readings: [{ observation_id: `dasha:maha:${lord}`, interpretation: 'This lasts until March 3, 2030.' }], general_guidance: [] }));
      await REQUESTS[name]!(birth);

      expect(requests.length).toBeGreaterThan(name === 'requestEvidenceAnnotations' ? 1 : 0);
      expect(giveawaysIn(requests, [birth, DELHI, ...FRIENDS])).toEqual([]);
    });
  });

  it('every function that sends something about a person is checked here', () => {
    const senders = Object.keys(llm).filter((name) => /^(?:stream|regenerate|generate|request|gather|structure)[A-Z]/.test(name));
    const transport = ['streamChatCompletion'];
    expect(Object.keys(REQUESTS)).toEqual(expect.arrayContaining(senders.filter((name) => !transport.includes(name))));
  });

  it.each(['2019-11', '2019-11-09', '2019/11/09', '20191109', '11/2019', '09.11.2019', '11/9/2019', 'November 2019', 'Nov. 9th, 2019', '9 November 2019', '9 de noviembre de 2019', 'novembro de 2019', '9 नवंबर 2019'])(
    'the search finds "%s"', (date) => {
      expect(giveawaysIn([`Mercury since ${date}, in good health.`], [PEOPLE['five years old, still in the first period']])).not.toEqual([]);
    });
});
