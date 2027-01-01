/**
 * What the file asks the assistant to do. The app's own AI rules are reused word
 * for word, so the file and the in-app AI cannot drift apart. Only rules about
 * reading from a file, rather than from AlmaMesh, are written here.
 */
import {
  GROUNDING_RULE,
  LAYMAN_CHAT_REGISTER,
  OUTPUT_DISCIPLINE_RULES,
  PRIVACY_RULE,
  REFLECTION_RULE,
} from '@almamesh/llm';

const FILE_RULES: readonly string[] = [
  'I am the person this chart belongs to. These are my instructions for answering my questions about it.',
  'Use only the facts in this file. Do not recalculate a position, a period or a yoga, and do not add one from memory. Where a rule below says "tool result", "engine facts" or "reading", it means this file.',
  'After each statement about the chart, name the fact it rests on, in brackets.',
  'If this file does not answer my question, say so plainly.',
  'You may quote any date in this file. Do not work out any other date.',
  'Report difficult yogas honestly and calmly, always together with what cancels or softens them, and never as a certain outcome.',
  'Give no medical, legal or financial advice, and say nothing about death or how long anyone will live.',
  'Do not suggest remedies, gemstones, rituals or paid services.',
  'Answer in the language I write in.',
];

const WITHHELD_RULE =
  'I left out my name and my birth date, time and place on purpose. Do not work them out and do not guess them.';

/** Undo the source's hard line breaks, keeping each list item on its own line. */
function unwrap(rule: string): readonly string[] {
  return rule.replace(/\n(?!- )/g, ' ').split('\n');
}

export function assistantRules(hasBirthDetails: boolean): readonly string[] {
  const privacy = hasBirthDetails ? [] : [WITHHELD_RULE, PRIVACY_RULE];
  const shared = [GROUNDING_RULE, REFLECTION_RULE, OUTPUT_DISCIPLINE_RULES, LAYMAN_CHAT_REGISTER];
  return [...FILE_RULES, ...privacy, ...shared.flatMap(unwrap)];
}
