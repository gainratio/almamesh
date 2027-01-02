import { pdf } from '@react-pdf/renderer';

import { canonicalizeFontSubsetTags } from '../../lib/reportPdfDeterminism';
import { AssistantDocument, type AssistantDocumentProps } from './AssistantDocument';

/** Render to bytes that are identical for identical input. Fonts are registered by the caller. */
export async function renderAssistantPdf(props: AssistantDocumentProps): Promise<Blob> {
  const rendered = await pdf(<AssistantDocument {...props} />).toBlob();
  const bytes = canonicalizeFontSubsetTags(new Uint8Array(await rendered.arrayBuffer()));
  return new Blob([bytes], { type: 'application/pdf' });
}
