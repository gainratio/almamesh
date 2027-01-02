/**
 * Make the PDF for an AI assistant in the browser and save it. The renderer is
 * loaded on demand, as for the report PDF, so neither page pays for it up front.
 */
import type { AssistantFileInput } from '../components/assistant-pdf/assistantFile';
import { saveBlob } from './saveBlob';

/** Resolves with the name the file was saved under, so that the page can tell the person. */
export async function downloadAssistantPdf(input: AssistantFileInput): Promise<string> {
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
  return fileName;
}
