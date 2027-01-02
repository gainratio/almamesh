/**
 * Where the person lives now stays on this device (legal.json). This file decides what an AI request
 * may carry of it: chatTurn.ts and chatSummaryProvider.ts send saved texts and tool results only as
 * they come out of here. What the person types goes as typed, and the AI is told the place of a trip
 * or of a question about another city.
 */
import { LEFT_OUT } from '@almamesh/llm';
import type { ChatMessage, ChatToolCallPart } from '@almamesh/shared-types';
import { useChatStore } from '@almamesh/store';

import { READ_PERIOD_TOOL_NAME } from './periodReading';
import { placeHider, withoutTimeZones } from './placeNames';
import { movedTheChat } from './travelIntent';

/** locationTool.ts's own name: importing it from there would load the AI SDK with the page. */
const SET_CURRENT_LOCATION_TOOL_NAME = 'set_current_location';
/** The fields that name a place beside its time zone (read_period's `place`, travel's result). */
const NAME_FIELDS: ReadonlySet<string> = new Set(['label', 'place_label']);

const hasWords = (text: string): boolean => /[\p{L}\p{N}]/u.test(text);

/** `label` is a city of `homes`, also as another list writes it ("Curitiba, Brazil"). */
export const isHome = (label: string, homes: readonly string[]): boolean =>
  hasWords(label) && homes.some((home) => !hasWords(placeHider(home)(label)));

/** A trip's place as the AI is told it: not at all when it is the home city. */
export const toldPlace = <P extends { readonly label: string }>(place: P | undefined, homes: readonly string[]): P | undefined =>
  place && isHome(place.label, homes) ? undefined : place;

/** A tool's result without the home city. A time zone stays only beside the name of another place. */
export function resultForAi(result: unknown, homes: readonly string[]): unknown {
  if (typeof result === 'string') return withoutTimeZones(result);
  if (Array.isArray(result)) return result.map((item) => resultForAi(item, homes));
  if (typeof result !== 'object' || result === null) return result;
  const fields = Object.entries(result);
  const elsewhere = fields.some(([key, value]) => NAME_FIELDS.has(key) && typeof value === 'string' && hasWords(value) && !isHome(value, homes));
  const told = (value: unknown): unknown => {
    if (typeof value === 'string' && isHome(value, homes)) return null;
    const kept = resultForAi(value, homes);
    return kept === LEFT_OUT ? (elsewhere ? value : null) : kept;
  };
  return Object.fromEntries(fields.map(([key, value]) => [key, told(value)]));
}

export interface EarlierTexts {
  /** An earlier answer of the AI, which writes a name with its capital. */
  readonly answer: (text: string) => string;
  /** Text looked up for the AI (notes, other chats, a summary). People typed some of it, in small letters too. */
  readonly recalled: (text: string) => string;
}

/** Saved texts without the names of `homes` and without time zones; the names of `trip` stay, the AI is told them. */
export function textsForAi(homes: readonly string[], trip?: string): EarlierTexts {
  const without = (typed: boolean) => {
    const hiders = homes.map((home) => placeHider(home, { typed, told: trip }));
    return (text: string) => hiders.reduce((kept, hide) => hide(kept), withoutTimeZones(text));
  };
  return { answer: without(false), recalled: without(true) };
}

function labelOf(place: unknown): string[] {
  const label: unknown = typeof place === 'object' && place !== null ? (place as { readonly label?: unknown }).label : place;
  return typeof label === 'string' ? [label] : [];
}

/** The places a saved call's result names, when the call was about home. */
function homesIn({ toolName, args, result }: ChatToolCallPart, onTrip: boolean): string[] {
  const place = typeof args.place === 'string' ? args.place.trim().toLowerCase() : 'trip'; // null is the chat's own place
  const aboutHome = toolName === SET_CURRENT_LOCATION_TOOL_NAME || place === 'home' || (toolName === READ_PERIOD_TOOL_NAME && place === 'trip' && !onTrip);
  if (!aboutHome || typeof result !== 'object' || result === null) return [];
  const named = result as { readonly place?: unknown; readonly previous_place?: unknown; readonly place_label?: unknown };
  return [named.place, named.previous_place, named.place_label].flatMap(labelOf);
}

const toolCalls = (message: ChatMessage): ChatToolCallPart[] => (message.parts ?? []).filter((part) => part.type === 'tool-call');

/**
 * Every home that a person's saved chats name. Earlier versions told it to the AI, so old answers
 * repeat it, also after the person moved or cleared it in Settings.
 */
export function savedHomes(profileId: string | undefined): string[] {
  const { threads, messages } = useChatStore.getState();
  const homes = Object.values(threads).filter((thread) => thread.profile_id === profileId).flatMap((thread) =>
    (messages[thread.id] ?? []).flatMap((message) => {
      // An answer that started a trip moved into the trip's chat: it was written before the trip.
      const onTrip = thread.as_of !== undefined && !movedTheChat(message);
      return toolCalls(message).flatMap((call) => homesIn(call, onTrip));
    }));
  return [...new Set(homes)];
}
