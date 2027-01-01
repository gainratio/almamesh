/**
 * Builds the "PDF for an AI assistant" as plain data: what the person reads and the
 * questions they can copy, then the instructions for the assistant and the chart facts.
 * `birthDetails` is the only input that names the person, so a caller that does
 * not pass it cannot put a name or birth detail in the file.
 */
import type { TFunction } from 'i18next';

import { assistantFacts, type AssistantFactsInput } from './assistantFacts';
import { assistantRules } from './assistantRules';
import type { AssistantBirthDetails, AssistantFile, AssistantSection } from './types';

export interface AssistantFileInput extends AssistantFactsInput {
  readonly birthDetails?: AssistantBirthDetails;
  readonly t: TFunction<'report'>;
}

const QUESTIONS = ['work', 'periods', 'yogas', 'relationships', 'year'] as const;

function birthDetailsSection(details: AssistantBirthDetails): AssistantSection {
  const rows: readonly (readonly [label: string, value: string])[] = [
    ['Name', details.name],
    ['Birth date', details.date],
    ['Birth time', details.time],
    ['Time zone', details.timeZone],
    ['Birth place', details.place],
  ];
  return {
    heading: 'Birth details',
    lines: rows.filter(([, value]) => value !== '').map(([label, value]) => `${label}: ${value}`),
  };
}

export function buildAssistantFile({ t, birthDetails, ...facts }: AssistantFileInput): AssistantFile {
  const contents = birthDetails ? 'contents_identified' : 'contents_private';
  return {
    title: t('assistant_file.title'),
    sections: [
      {
        heading: t('assistant_file.for_you'),
        lines: [t('assistant_file.what'), t('assistant_file.how'), t(`assistant_file.${contents}`)],
      },
      {
        heading: t('assistant_file.questions_heading'),
        lines: QUESTIONS.map((key, index) => `${index + 1}. ${t(`assistant_file.questions.${key}`)}`),
      },
      { heading: 'Instructions for the assistant', lines: assistantRules(birthDetails !== undefined) },
      ...(birthDetails ? [birthDetailsSection(birthDetails)] : []),
      ...assistantFacts(facts),
    ],
  };
}

/** The file as plain text: what a person or a program should get back out of the PDF. */
export function assistantFileText({ title, sections }: AssistantFile): string {
  return [title, ...sections.map(({ heading, lines }) => [heading, ...lines].join('\n'))].join('\n\n');
}
