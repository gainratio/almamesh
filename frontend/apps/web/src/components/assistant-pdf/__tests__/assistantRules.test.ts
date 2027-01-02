/**
 * A person reads these instructions before their assistant does, so they are short
 * plain sentences, not the prompt the app sends to its own AI. Both must still ask
 * for the same things: CARRIED_BY says which lines of the file carry each app rule.
 */
import { createHash } from 'node:crypto';

import { buildChatMessages, sanitizeChartForLlm } from '@almamesh/llm';
import { describe, expect, it } from 'vitest';

import { ASSISTANT_CHART, ASSISTANT_INPUT, BIRTH_DETAILS } from '../../../test/assistantFixtures';
import { buildAssistantFile, type AssistantFileInput } from '../assistantFile';

function rulesOf(input: AssistantFileInput): readonly string[] {
  const sections = buildAssistantFile(input).sections;
  return sections.find(({ heading }) => heading === 'Instructions for the assistant')?.lines ?? [];
}

const RULES = rulesOf(ASSISTANT_INPUT);
const FILE_LINES = buildAssistantFile(ASSISTANT_INPUT).sections.flatMap(({ lines }) => lines);

/** The app's rules for its own AI, one per paragraph, read from the messages it really sends. */
function appRules(): readonly string[] {
  const facts = sanitizeChartForLlm(ASSISTANT_CHART, ASSISTANT_INPUT.asOf);
  const [system = '', user = ''] = buildChatMessages(facts, 'What about work?').map(({ content }) => String(content));
  const [register = ''] = user.split('\nChart facts (');
  return [...system.split('\n\n'), register];
}

/** A rule's fingerprint and first words: any change to its text changes this. */
function id(rule: string): string {
  return `${createHash('sha256').update(rule).digest('hex').slice(0, 8)} ${rule.slice(0, 30)}`;
}

/** Each app rule, and how the lines of the file that say the same thing begin. No lines means the file does not need it. */
const CARRIED_BY: readonly (readonly [appRule: string, fileLines: readonly string[]])[] = [
  // Who the app's AI is. The person's assistant already has a voice of its own.
  ['5fa42590 You are a warm, wise Vedic ast', []],
  ['4284ab59 They may ask about their chart', ['Tell me about the difficult parts']],
  ['6d00bfab Ground EVERY answer in THIS ch', ['Use only the facts in this file', 'After each thing you say', 'If this file does not answer']],
  ['7575fb84 TIME PERIODS: never present to', ['As-of date:']],
  ['bbc8b3e3 PERIOD READING: the reading is', ['Be specific', 'After each thing you say', 'Tell me about the difficult parts', 'A chart shows themes']],
  ['fc0d1611 REFLECTION, NOT FORETELLING (A', ['A chart shows themes', 'If I ask when', 'Be specific', 'Tell me about the difficult parts']],
  ['af47ce59 PRIVACY: never name, guess or ', ['I left out my name and birth details']],
  ["67f9dd96 Mirror the user's vocabulary, ", ['Use short, everyday sentences in the language I write in']],
  ['5d59562b OUTPUT DISCIPLINE (ABSOLUTE): ', ['Use only the facts in this file', 'You may quote any date', 'Angles (kendra)']],
  // How the app lays out an answer on its own screen.
  ['0b0e27b2 Respond in clear, well-structu', []],
  ['d6e6cdcb Write crystal-clear 8th-grade ', ['Use short, everyday sentences']],
];

describe('the instructions to the assistant', () => {
  it('have a place for every rule the app gives its own AI', () => {
    expect(
      appRules().map(id),
      'An app rule is new or changed. Decide how the file says it, then update its row in CARRIED_BY.',
    ).toEqual(CARRIED_BY.map(([appRule]) => appRule));
  });

  it.each(CARRIED_BY)('carry "%s"', (_, starts) => {
    for (const start of starts) expect(FILE_LINES.filter((line) => line.startsWith(start)), start).toHaveLength(1);
  });

  it('are at most 16 short lines that a person can read', () => {
    const longest = rulesOf({ ...ASSISTANT_INPUT, birthTime: 'unknown' });
    expect(longest.length).toBeGreaterThan(0);
    expect(longest.length).toBeLessThanOrEqual(16);
    for (const line of longest) {
      expect(line.length, line).toBeLessThanOrEqual(180);
      expect(line, 'no shouting').not.toMatch(/[A-Z]{4}/);
      expect(line, 'no words from inside the app').not.toMatch(/\b(?:tool|engine|prompt|fence|finished prose)\b/i);
    }
  });

  it.each([
    ['only this file', /only the facts in this file/],
    ['no recalculating', /do not recalculate/i],
    ['no aspects, which the file does not have', /Do not recalculate a position, an aspect, a period or a yoga, and do not add one from memory/],
    ['the fact behind each statement', /name the fact behind it in brackets/],
    ['what the file does not answer', /does not answer my question, say so/],
    ['no foretelling', /not say that something will happen or did happen, and do not give odds/],
    ['a question about when', /If I ask when something will happen, say first that a chart cannot tell/],
    ['the houses in each group', /Angles \(kendra\) are houses 1, 4, 7 and 10\. Trines \(trikona\) are 1, 5 and 9\. Growth houses \(upachaya\) are 3, 6, 10 and 11\. Difficult houses \(dusthana\) are 6, 8 and 12\./],
    ['leaving nothing difficult out', /difficult parts of my chart as plainly as the good ones\. Do not leave one out to be kind/],
    ['difficult yogas', /difficult yoga, also say what cancels or softens it/],
    ['no fear', /do not frighten me/],
    ['no remedies', /not suggest remedies, gemstones, rituals or paid services/],
    ['no professional advice', /not give medical, legal or financial advice/],
    ['no death', /nothing about death/],
    ['language', /in the language I write in/],
  ])('cover %s', (_, rule) => expect(RULES.join('\n')).toMatch(rule));

  it('ask the assistant not to work out withheld birth details', () => {
    expect(RULES.join('\n')).toMatch(/left out my name and birth details on purpose\. Do not work them out/);
  });

  it('ask it to say so each time it uses something that an unknown birth time makes uncertain', () => {
    const rule = /^I do not know my birth time, so the ascendant, the houses, the Moon, the periods and their dates are uncertain\. Say so each time you use one of them\.$/m;
    expect(rulesOf({ ...ASSISTANT_INPUT, birthTime: 'unknown' }).join('\n')).toMatch(rule);
    expect(RULES.join('\n')).not.toMatch(/do not know my birth time/);
  });

  it('drop that request once the person has added the details', () => {
    expect(rulesOf({ ...ASSISTANT_INPUT, birthDetails: BIRTH_DETAILS }).join('\n')).not.toMatch(/left out|work them out/);
  });
});
