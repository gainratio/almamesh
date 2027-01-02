/**
 * Make the PDF for an AI assistant in the browser and save it. The renderer is
 * loaded on demand, as for the report PDF, so neither page pays for it up front.
 */
import type { AssistantFileInput } from '../components/assistant-pdf/assistantFile';
import type { AssistantFile } from '../components/assistant-pdf/types';
import { saveBlob } from './saveBlob';

/** What the page tells the person about the file it saved. */
export interface SavedAssistantFile extends Pick<AssistantFile, 'asOfDay' | 'hasSkyFacts'> {
  readonly fileName: string;
}

export async function downloadAssistantPdf(input: AssistantFileInput): Promise<SavedAssistantFile> {
  const { buildAssistantFile, registerReportFonts, renderAssistantPdf } = await import('../components/assistant-pdf');
  registerReportFonts();
  const file = buildAssistantFile(input);
  const blob = await renderAssistantPdf({
    file,
    footerNote: input.t('assistant_file.footer'),
    creationDate: input.asOf.instant,
  });
  const fileName = `${file.baseName}.pdf`;
  saveBlob(blob, fileName);
  return { fileName, asOfDay: file.asOfDay, hasSkyFacts: file.hasSkyFacts };
}
