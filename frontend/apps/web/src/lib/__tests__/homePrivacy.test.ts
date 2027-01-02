/**
 * What may be told to the AI about where the person lives now: nothing (legal.json). The results
 * below have the tools' own types. homeCityStaysHere.test.tsx runs the whole chat with the real tools.
 */
import type { ChatToolCallPart } from '@almamesh/shared-types';
import { useChatStore } from '@almamesh/store';
import { beforeEach, describe, expect, it } from 'vitest';

import { isHome, resultForAi, savedHomes, textsForAi } from '../homePrivacy';
import type { ReadPeriodAsk } from '../readPeriod';
import type { TravelNeedsConfirmation, TravelQueued } from '../travelTool';

const CURITIBA = 'Curitiba, Paraná, Brazil';
const AT_HOME = { label: CURITIBA, timezone: 'America/Sao_Paulo' };
const VADODARA = { label: 'Vadodara, India', timezone: 'Asia/Kolkata' };

describe('isHome', () => {
  it.each([
    [CURITIBA, true],
    ['Curitiba, Brazil', true],
    ['Londrina, Paraná, Brazil', false],
    ['Paraná, Entre Ríos, Argentina', false],
    ['Brazil, Indiana, United States', false],
    ['', false],
  ])('for a person in Curitiba, "%s": %s', (label, home) => {
    expect(isHome(label, [CURITIBA])).toBe(home);
  });

  it('a city of the same name somewhere else is not home', () => {
    expect(isHome('Springfield, Illinois, United States', ['Springfield, Missouri, United States'])).toBe(false);
  });

  it('nowhere is home while none is saved', () => {
    expect(isHome(CURITIBA, [])).toBe(false);
  });
});

describe('a tool result for the AI', () => {
  const queued: TravelQueued = { status: 'queued', action: 'travel', period_label: 'May 2019', place_label: AT_HOME.label, time_zone: AT_HOME.timezone };
  const offered: TravelNeedsConfirmation = { status: 'needs_confirmation', action: 'travel', to: '2019-05', place: CURITIBA, period_label: 'May 2019', note: 'Nothing moved.' };

  it.each<[string, unknown, unknown]>([
    ['a reading at home', { place: AT_HOME, cite: { period: 'May 2019', place: CURITIBA } }, { place: { label: null, timezone: null }, cite: { period: 'May 2019', place: null } }],
    ['a reading with no city saved: its zone is where the device is', { place: { timezone: 'America/Sao_Paulo' } }, { place: { timezone: null } }],
    ['a trip to the home city', queued, { ...queued, place_label: null, time_zone: null }],
    ['a trip there that the chat offers', offered, { ...offered, place: null }],
    ['a note about the clocks', { notes: ['2018-11-04 00:30 did not exist in America/Sao_Paulo: the clocks skipped that hour'] }, { notes: ['2018-11-04 00:30 did not exist in […]: the clocks skipped that hour'] }],
  ])('%s', (_what, result, told) => {
    expect(resultForAi(result, [CURITIBA])).toEqual(told);
  });

  it('a move: neither the new home nor the old one', () => {
    const moved = { status: 'saved', place: { label: 'Lisbon, Lisbon, Portugal', timezone: 'Europe/Lisbon' }, previous_place: AT_HOME };
    expect(resultForAi(moved, [CURITIBA, 'Lisbon, Lisbon, Portugal'])).toEqual({ status: 'saved', place: { label: null, timezone: null }, previous_place: { label: null, timezone: null } });
  });

  it('everything else as it is: another city with its zone, cities to choose from, the facts', () => {
    const choose: ReadPeriodAsk = { status: 'place_not_chosen', candidates: [CURITIBA, 'Curitiba, Rio Grande do Norte, Brazil'], ask: 'Ask the user which one they meant.' };
    const result = { place: VADODARA, cite: { place: VADODARA.label, maha: ['Jupiter, rules your 2nd house'], moon: [] }, themes: { career: { confidence: 0.7, clash: false } }, close_up: null, choose };
    expect(resultForAi(result, [CURITIBA])).toEqual(result);
  });
});

describe('earlier texts for the AI', () => {
  it('an answer loses the city and every time zone; what people typed also in small letters', () => {
    const { answer, recalled } = textsForAi([CURITIBA]);
    expect(answer('May 2019 in Curitiba, Paraná, Brazil (America/Sao_Paulo): steady.')).toBe('May 2019 in […] ([…]): steady.');
    expect(recalled('I live in curitiba (America/Sao_Paulo).')).toBe('I live in […] ([…]).');
  });

  it('without a saved city the time zone still goes', () => {
    expect(textsForAi([]).answer('Read in Asia/Kolkata.')).toBe('Read in […].');
  });

  it("every saved home goes, and the names of the trip's place stay", () => {
    const { answer } = textsForAi([CURITIBA, 'Mumbai, Maharashtra, India'], VADODARA.label);
    expect(answer('From Mumbai to Vadodara, India, then Curitiba. India suits you.')).toBe('From […] to Vadodara, India, then […]. India suits you.');
  });
});

describe('the homes that saved chats name', () => {
  const PROFILE = 'p1';
  const TRIP = { start: '2019-05-01', end: '2019-05-31', granularity: 'month' as const, place: { ...VADODARA, latitude: 22.3072, longitude: 73.1812 } };
  const call = (toolName: string, args: ChatToolCallPart['args'], result: unknown): ChatToolCallPart => ({ type: 'tool-call', toolCallId: `c-${toolName}`, toolName, args, result, status: 'complete' });
  const reading = (place: string | null, label: string) => call('read_period', { start: '2019-05', place }, { period: {}, place: { label, timezone: 'Asia/Tokyo' } });
  const save = (parts: readonly ChatToolCallPart[], { on, profile = PROFILE }: { on?: typeof TRIP; profile?: string } = {}) => {
    const chat = useChatStore.getState();
    chat.appendMessage(chat.startThread(profile, undefined, on), 'assistant', 'An answer.', { parts: [...parts, { type: 'text', text: 'An answer.' }] });
  };

  beforeEach(() => useChatStore.setState({ threads: {}, messages: {}, summaries: {} }));

  it.each<[string, ChatToolCallPart, string[]]>([
    ['a reading that named no place', reading(null, CURITIBA), [CURITIBA]],
    ['a reading at "Home"', reading(' Home ', CURITIBA), [CURITIBA]],
    ['a reading of another city', reading('Vadodara', VADODARA.label), []],
    ['a trip to "home"', call('travel', { to: '2019-05', place: 'home' }, { status: 'queued', place_label: CURITIBA }), [CURITIBA]],
    ['the offer of one', call('travel', { to: '2019-05', place: 'home' }, { status: 'needs_confirmation', place: CURITIBA }), [CURITIBA]],
    ['a trip to another city', call('travel', { to: '2019-05', place: 'Vadodara' }, { status: 'queued', place_label: VADODARA.label }), []],
    ['a city that was saved, and the one before', call('set_current_location', { place: 'Lisbon' }, { status: 'saved', place: { label: 'Lisbon, Portugal' }, previous_place: { label: CURITIBA } }), ['Lisbon, Portugal', CURITIBA]],
    ['a reading with no city', call('read_period', { start: '2019-05', place: null }, { period: {}, place: { timezone: 'Asia/Tokyo' } }), []],
    ['a call that failed', call('read_period', { start: '2019-05', place: null }, undefined), []],
  ])('in a chat of today: %s', (_what, part, homes) => {
    save([part]);
    expect(savedHomes(PROFILE)).toEqual(homes);
  });

  it("on a trip: only \"home\", because no place means the trip's", () => {
    save([reading(null, VADODARA.label), reading('home', CURITIBA)], { on: TRIP });
    expect(savedHomes(PROFILE)).toEqual([CURITIBA]);
  });

  it('the answer that started the trip was written before it, so no place may still mean home', () => {
    save([reading(null, CURITIBA), call('travel', { to: '2019-05', place: 'Vadodara' }, { status: 'queued', place_label: VADODARA.label })], { on: TRIP });
    expect(savedHomes(PROFILE)).toEqual([CURITIBA]);
  });

  it("nobody else's", () => {
    save([reading(null, CURITIBA)], { profile: 'p2' });
    expect(savedHomes(PROFILE)).toEqual([]);
  });
});
