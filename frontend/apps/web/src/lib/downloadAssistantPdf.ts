/**
 * Make the PDF for an AI assistant in the browser and save it. The renderer is
 * loaded on demand, as for the report PDF, so neither page pays for it up front.
 */
import type { AssistantFileInput } from '../components/assistant-pdf/assistantFile';
import { saveBlob } from './saveBlob';

export interface DownloadAssistantPdfInput extends AssistantFileInput {
  /** Without the extension. Never the person's name: assistants show file names. */
  readonly fileBaseName: string;
}

export async function downloadAssistantPdf({ fileBaseName, ...input }: DownloadAssistantPdfInput): Promise<void> {
  const { buildAssistantFile, registerReportFonts, renderAssistantPdf } = await import('../components/assistant-pdf');
  registerReportFonts();
  const blob = await renderAssistantPdf({
    file: buildAssistantFile(input),
    footerNote: input.t('assistant_file.footer'),
    creationDate: input.asOf.instant,
  });
  saveBlob(blob, `${fileBaseName}.pdf`);
}
