import { structureLifeEvents, type PromptLanguage, type ProviderConfig } from '@almamesh/llm';
import type { LifeEventCategory } from '@almamesh/shared-types';
import type { Language, LifeEventInput } from '@almamesh/store';

import { formatEventDate } from './dates';
import { findWrittenDates } from './writtenDates';

interface PreparationOptions {
  readonly aiConfigured: boolean;
  readonly config: ProviderConfig;
  readonly language: PromptLanguage;
}

interface CategoryRule {
  readonly category: LifeEventCategory;
  readonly pattern: RegExp;
}

const CATEGORY_RULES: readonly CategoryRule[] = [
  { category: 'marriage', pattern: /\b(marri(?:ed|age)|wedding|casei|me case|casou|matrimonio|casamento)\b|शादी|विवाह/i },
  { category: 'engagement', pattern: /\bengag(?:ed|ement)\b/i },
  { category: 'breakup', pattern: /\b(divorc(?:e|ed)|breakup|separat(?:ed|ion))\b/i },
  { category: 'childbirth', pattern: /\b(childbirth|gave birth|child was born|baby was born)\b/i },
  { category: 'promotion', pattern: /\bpromot(?:ed|ion)\b/i },
  { category: 'job_loss', pattern: /\b(lost my job|laid off|redundan(?:t|cy))\b/i },
  { category: 'business_start', pattern: /\b(started|launched|founded)\b.{0,24}\b(business|company|consulting|practice)\b/i },
  { category: 'career_change', pattern: /\b(changed|switched|new|cambie|cambio|mudei|mudanca)\b.{0,20}\b(careers?|jobs?|roles?|carrera|trabajo|carreira|emprego)\b|नई नौकरी|(?:नौकरी|करियर).{0,20}बदल/i },
  { category: 'relocation', pattern: /\b(moved|relocated|relocation)\b/i },
  { category: 'property_purchase', pattern: /\b(bought|purchased)\b.{0,20}\b(home|house|property)\b/i },
  { category: 'windfall', pattern: /\b(inheritance|windfall|lottery)\b/i },
  { category: 'expense_shock', pattern: /\b(major expense|debt crisis|financial loss)\b/i },
  { category: 'surgery', pattern: /\b(surgery|operation)\b/i },
  { category: 'health_issue', pattern: /\b(diagnos(?:ed|is)|illness|health issue)\b/i },
  { category: 'higher_studies', pattern: /\b(university|college|graduat(?:ed|ion)|degree)\b/i },
  { category: 'litigation', pattern: /\b(lawsuit|litigation|court case|legal dispute)\b/i },
  { category: 'family_rupture', pattern: /\b(estranged|family rupture|family conflict)\b/i },
];

/** Ends a sentence. */
const SENTENCE_BREAK = /[.!?;।\n]+/u;
/** Ends one thing that happened and starts the next, in the app's four languages. */
const CLAUSE_BREAK = /,|\s(?:and|then|but|y|luego|pero|e|depois|mas|और|फिर|लेकिन)\s/iu;
/** So few words before a date ("In", "On the", "En el año") only lead up to it. */
const LEAD_IN = /^[\s,]*(?:[\p{L}\p{M}]+\s+){0,3}$/u;
/** Commas, bullets and brackets left at either end of words cut out of a sentence. */
const LOOSE_ENDS = /^[^\p{L}\p{N}(]+|[\s,(]+$/gu;
/** Longest summary kept, in characters. The AI reader is held to the same length. */
const SUMMARY_MAX = 120;

const firstPart = (text: string, end: RegExp): string => text.split(end)[0] ?? '';
const lastPart = (text: string, end: RegExp): string => text.split(end).at(-1) ?? '';

function categoryOf(text: string): LifeEventCategory | undefined {
  const normalized = text.normalize('NFD').replace(/\p{Diacritic}/gu, '');
  return CATEGORY_RULES.find((rule) => rule.pattern.test(normalized))?.category;
}

/** What follows a date in its own sentence. Words that lead up to the next date are left to that one. */
function wordsAfter(untilNextDate: string, isLastDate: boolean): string {
  const sentence = firstPart(untilNextDate, SENTENCE_BREAK);
  if (isLastDate || sentence !== untilNextDate) return sentence;
  return sentence.slice(0, sentence.length - lastPart(sentence, CLAUSE_BREAK).length) || sentence;
}

/**
 * The words around a date that say what happened, nearest first. The whole rest of the
 * sentence counts only when the date opens it: "In June 2018, I got married".
 */
function whatHappened(
  before: string,
  after: string,
): { readonly category: LifeEventCategory; readonly head: string; readonly tail: string } | undefined {
  const own = lastPart(before, CLAUSE_BREAK);
  const nearestFirst = [
    { head: own, tail: '' },
    { head: own, tail: firstPart(after, CLAUSE_BREAK) },
    { head: before, tail: '' },
    ...(LEAD_IN.test(before) ? [{ head: before, tail: after }] : []),
  ];
  for (const words of nearestFirst) {
    const category = categoryOf(`${words.head} ${words.tail}`);
    if (category) return { category, ...words };
  }
  return undefined;
}

/** One clean line for a list, without loose ends from the sentence it was cut out of. */
function tidy(text: string): string {
  const line = text.replace(/\s+/g, ' ').replace(LOOSE_ENDS, '').slice(0, SUMMARY_MAX);
  return /\([^)]*$/.test(line) ? `${line})` : line;
}

/** One event for each date that has something happening around it. */
export function deterministicallyStructureNarrative(
  narrative: string,
  language: Language,
): readonly LifeEventInput[] {
  const text = narrative.normalize('NFC');
  const dates = findWrittenDates(text, language);
  const events: LifeEventInput[] = [];
  let used = 0; // The text up to here belongs to an earlier date.
  for (const [i, { index, words, date, precision }] of dates.entries()) {
    const end = index + words.length;
    const before = lastPart(text.slice(used, index), SENTENCE_BREAK);
    const after = wordsAfter(text.slice(end, dates[i + 1]?.index), i === dates.length - 1);
    const said = whatHappened(before, after);
    used = end + (said?.tail.length ?? 0);
    if (!said) continue;
    const summary = tidy(said.head + words + said.tail);
    events.push({ description: summary, summary, date, category: said.category, precision });
  }
  return events;
}

/** One line for a list: "Marriage (June 2018)". The date is left out when the words already say it. */
export function describeLifeEvent({ description, date, precision }: LifeEventInput): string {
  if (!date) return description;
  const known = formatEventDate(date, precision);
  // After a digit it is the end of a longer date: 12/06/2018 does not tell the reader "2018" is all we kept.
  const alreadySaid = new RegExp(`(?<!\\d[\\s/.-]?)${known}`, 'u').test(description);
  return alreadySaid ? description : `${description} (${known})`;
}

function typedRows(
  rows: Awaited<ReturnType<typeof structureLifeEvents>>,
): readonly LifeEventInput[] {
  if (rows.status !== 'ok') return [];
  return rows.events.map((event) => {
    const description = event.summary ?? event.category.replaceAll('_', ' ');
    return { ...event, description };
  });
}

/**
 * Turn onboarding prose into one persisted row per event. Configured AI gets
 * the first attempt through the allowlisted typed structurer; deterministic
 * date/category extraction is the zero-egress fallback. If neither can safely
 * structure a row, retain one local draft for manual completion later.
 */
export async function prepareOnboardingLifeEvents(
  text: string,
  options: PreparationOptions,
): Promise<readonly LifeEventInput[]> {
  const narrative = text.trim();
  if (options.aiConfigured) {
    const result = await structureLifeEvents(
      narrative,
      options.config,
      options.language,
    ).catch(() => ({ status: 'error' }) as const);
    const structured = typedRows(result);
    if (structured.length > 0) return structured;
  }
  const deterministic = deterministicallyStructureNarrative(narrative, options.language);
  return deterministic.length > 0 ? deterministic : [{ description: narrative }];
}
