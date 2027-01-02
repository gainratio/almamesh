/**
 * downloadMatchPdf — generate the @react-pdf Kundli Matching / Relationship
 * report as a Blob entirely on-device and trigger a browser download.
 * Keeps `@react-pdf/renderer` out of `MeshEdge`'s static import graph.
 */

import type { BuildMatchPdfInput } from '../components/report-pdf/buildMatchPdfData';
import { canonicalizeFontSubsetTags } from './reportPdfDeterminism';
import { saveBlob } from './saveBlob';

export interface DownloadMatchPdfInput extends BuildMatchPdfInput {
  readonly fileBaseName: string;
}

export async function downloadMatchPdf(input: DownloadMatchPdfInput): Promise<void> {
  const { pdf } = await import('@react-pdf/renderer');
  const { MatchReportDocument, buildMatchPdfData, registerReportFonts } = await import(
    '../components/report-pdf'
  );

  registerReportFonts();

  const data = buildMatchPdfData(input);
  const rawBlob = await pdf(<MatchReportDocument data={data} />).toBlob();
  const rawBytes = new Uint8Array(await rawBlob.arrayBuffer());
  const canonical = canonicalizeFontSubsetTags(rawBytes);
  const blob = new Blob([canonical as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
  saveBlob(blob, `${input.fileBaseName}.pdf`);
}
