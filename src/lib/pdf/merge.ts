import { PDFDocument } from 'pdf-lib';
import { loadPdfDocument, saveCleanPdf } from './loadPdf';

export const MAX_MERGE_FILES = 50;

/**
 * Combines 2 or more PDFs in the exact array order given.
 * Multi-file output drops source Title and sets ToolShark Producer/Creator.
 */
export async function mergePdfs(
  inputs: ReadonlyArray<Uint8Array | ArrayBuffer>
): Promise<Uint8Array> {
  if (inputs.length < 2) {
    throw new Error('Select at least 2 PDF files to merge.');
  }
  if (inputs.length > MAX_MERGE_FILES) {
    throw new Error(`You can merge up to ${MAX_MERGE_FILES} PDF files at once.`);
  }

  const outDoc = await PDFDocument.create();

  for (const raw of inputs) {
    const srcDoc = await loadPdfDocument(raw);
    const pageCount = srcDoc.getPageCount();
    if (pageCount === 0) continue;
    const indices = Array.from({ length: pageCount }, (_, i) => i);
    const copied = await outDoc.copyPages(srcDoc, indices);
    for (const page of copied) {
      outDoc.addPage(page);
    }
  }

  return saveCleanPdf(outDoc, { keepTitle: false });
}
