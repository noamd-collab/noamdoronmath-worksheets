import corrections from '../data/worksheet-pdf-corrections.json';

/** A replacement print file retains the worksheet's catalog and progress ID. */
export function correctedWorksheetPdfPath(pdfId: string): string | undefined {
  if (Object.hasOwn(corrections, pdfId)) return `/worksheet-pdfs/corrections/${pdfId}.pdf`;
}
