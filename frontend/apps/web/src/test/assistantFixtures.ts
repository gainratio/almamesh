/**
 * The engine's own golden chart (a made-up birth: 1990-01-15 17:30 in Delhi),
 * with every predictive context, as the app holds it when a person exports.
 */
import type { SiderealChart } from '@almamesh/browser/types';
import i18next from 'i18next';

import '../i18n/config';
import {
  REPORT_AS_OF,
  REPORT_RAW_CHART,
} from '../../../../packages/llm/src/__tests__/report-fixture';
import type { AssistantFileInput } from '../components/assistant-pdf/assistantFile';
import type { AssistantBirthDetails, AssistantFile } from '../components/assistant-pdf/types';

export const ASSISTANT_CHART = REPORT_RAW_CHART;

export const ASSISTANT_INPUT: AssistantFileInput = {
  chart: ASSISTANT_CHART,
  asOf: REPORT_AS_OF,
  ayanamsaName: 'Lahiri',
  birthTime: { confidence: 'approximate', rectified: false },
  t: i18next.getFixedT('en', 'report'),
};

export const BIRTH_DETAILS: AssistantBirthDetails = {
  name: 'Reference Native',
  date: '1990-01-15',
  time: '17:30',
  timeZone: 'Asia/Kolkata',
  place: 'Delhi, India',
};

/** The file as plain text: what a person or a program should get back out of the PDF. */
export function assistantFileText({ title, sections }: AssistantFile): string {
  return [title, ...sections.map(({ heading, lines }) => [heading, ...lines].join('\n'))].join('\n\n');
}

/** The size the yoga catalog is growing toward on a single chart. */
export const MANY_YOGAS = 40;

const NATURES = ['supportive', 'mixed', 'challenging'] as const;

/** The golden's own yogas, numbered, labelled and repeated until the chart carries `MANY_YOGAS`. */
export function chartWithManyYogas() {
  const { yogas } = ASSISTANT_CHART;
  return {
    ...ASSISTANT_CHART,
    yogas: Array.from({ length: MANY_YOGAS }, (_, index) => {
      const yoga = yogas[index % yogas.length]!;
      const nature = NATURES[index % NATURES.length]!;
      return { ...yoga, display_name: `Yoga ${index + 1}: ${yoga.display_name}`, nature };
    }),
  } satisfies SiderealChart;
}
