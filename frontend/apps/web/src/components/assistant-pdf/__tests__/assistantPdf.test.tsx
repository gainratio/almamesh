// @vitest-environment node
/**
 * The file must come back out of the PDF as the words that went in, in order:
 * an assistant reads the extracted text, not the picture of the page.
 */
import i18next from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import {
  ASSISTANT_CHART,
  ASSISTANT_INPUT,
  BIRTH_DETAILS,
  MANY_YOGAS,
  assistantFileText,
  chartWithManyYogas,
} from '../../../test/assistantFixtures';
import { glyphSafe } from '../../report-pdf/glyphSafe';
import { registerReportFonts } from '../../report-pdf/theme';
import {
  a4ContentBoundViolations,
  footerGeometryViolations,
  inspectPdfWithPoppler,
  normalizePdfText,
  type InspectedPdf,
} from '../../report-pdf/__tests__/pdfPoppler';
import { buildAssistantFile, type AssistantFileInput } from '../assistantFile';
import { renderAssistantPdf } from '../renderAssistantPdf';
import type { AssistantFile } from '../types';

const CREATED = new Date('2026-06-09T12:00:00Z');

async function renderFile(file: AssistantFile, footerNote: string): Promise<Uint8Array> {
  const blob = await renderAssistantPdf({ file, footerNote, creationDate: CREATED });
  return new Uint8Array(await blob.arrayBuffer());
}

const render = (input: AssistantFileInput): Promise<Uint8Array> =>
  renderFile(buildAssistantFile(input), input.t('assistant_file.footer'));

/** Where the running footer starts, in points from the top of an A4 page. */
const FOOTER_TOP = 790;

/** Every word above the footer, in reading order. */
function bodyText(pdf: InspectedPdf): string {
  const words = pdf.pages.flatMap((page) => page.words.filter((word) => word.yMin < FOOTER_TOP));
  return normalizePdfText(words.map((word) => word.text).join(' '));
}

beforeAll(async () => {
  registerReportFonts('public/fonts');
  // The Hindi font stays loaded and remembers the words of the first PDF, so start as if another one was saved before.
  await renderFile({ title: 'वर्तमान', sections: [] }, '');
});

describe('the assistant PDF', () => {
  it.each(['en', 'es', 'pt'])('gives back every word of the file, in order (%s)', async (language) => {
    const input = { ...ASSISTANT_INPUT, t: i18next.getFixedT(language, 'report') };
    const pdf = await inspectPdfWithPoppler(await render(input));
    const file = buildAssistantFile(input);
    expect(bodyText(pdf)).toBe(normalizePdfText(glyphSafe(assistantFileText(file))));

    const [firstPage] = pdf.pages;
    const questions = file.sections[1]!;
    for (const question of questions.lines) expect(bodyText({ ...pdf, pages: [firstPage!] })).toContain(question);
  });

  it('keeps the rules and facts whole in the Hindi file, where they stay in English', async () => {
    const input = { ...ASSISTANT_INPUT, t: i18next.getFixedT('hi', 'report') };
    const pdf = await inspectPdfWithPoppler(await render(input));
    const english = buildAssistantFile(input).sections.slice(2);
    const body = bodyText(pdf);
    for (const line of english.flatMap((section) => [section.heading, ...section.lines])) {
      expect(body).toContain(normalizePdfText(glyphSafe(line)));
    }
  });

  it('keeps the end of every Hindi sentence', async () => {
    const input = { ...ASSISTANT_INPUT, t: i18next.getFixedT('hi', 'report') };
    const body = bodyText(await inspectPdfWithPoppler(await render(input)));
    const sentenceEnds = /[?।]/g;
    expect(body.match(sentenceEnds)).toEqual(assistantFileText(buildAssistantFile(input)).match(sentenceEnds));
  });

  it.each([
    ['the engine golden chart', ASSISTANT_CHART, 7],
    [`a chart with ${MANY_YOGAS} yogas`, chartWithManyYogas(), 8],
  ])('lays out %s inside the page, clear of the footer', async (_, chart, maxPages) => {
    const bounds = { footerNote: ASSISTANT_INPUT.t('assistant_file.footer'), footerFromPage: 1 };
    const pdf = await inspectPdfWithPoppler(await render({ ...ASSISTANT_INPUT, chart }));
    expect(a4ContentBoundViolations(pdf, bounds)).toEqual([]);
    expect(footerGeometryViolations(pdf, bounds)).toEqual([]);
    expect(pdf.pages.length).toBeLessThanOrEqual(maxPages);
  });

  it('is byte-identical for the same chart, and carries no birth detail in its metadata', async () => {
    const first = await render(ASSISTANT_INPUT);
    expect(await render(ASSISTANT_INPUT)).toEqual(first);
    const raw = Buffer.from(first).toString('latin1');
    expect(raw).toContain('D:20260609120000');
    const shared = Buffer.from(
      await render({ ...ASSISTANT_INPUT, birthDetails: BIRTH_DETAILS }),
    ).toString('latin1');
    for (const detail of Object.values(BIRTH_DETAILS)) {
      expect(raw).not.toContain(detail);
      expect(shared).not.toContain(detail);
    }
  });
});
