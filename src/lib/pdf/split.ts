import { PDFDocument } from 'pdf-lib';
import { loadPdfDocument, saveCleanPdf } from './loadPdf';

async function copySelectedPages(
  srcDoc: PDFDocument,
  pagesOneBased: ReadonlyArray<number>
): Promise<Uint8Array> {
  const total = srcDoc.getPageCount();
  if (pagesOneBased.length === 0) {
    throw new Error('Select at least 1 page.');
  }
  const indices = pagesOneBased.map((p) => {
    if (!Number.isInteger(p) || p < 1 || p > total) {
      throw new Error(`Page ${p} is out of range (1-${total}).`);
    }
    return p - 1;
  });

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, indices);
  for (const page of copied) {
    outDoc.addPage(page);
  }
  return saveCleanPdf(outDoc, {
    keepTitle: true,
    title: srcDoc.getTitle(),
  });
}

/**
 * Extracts selected 1-based pages from a single PDF into one new PDF in the given order.
 */
export async function extractPagesToPdf(
  bytes: Uint8Array | ArrayBuffer,
  pagesOneBased: ReadonlyArray<number>
): Promise<Uint8Array> {
  const srcDoc = await loadPdfDocument(bytes);
  return copySelectedPages(srcDoc, pagesOneBased);
}

/**
 * Splits a single PDF into multiple PDFs, one per 1-based page group.
 */
export async function splitPdfByGroups(
  bytes: Uint8Array | ArrayBuffer,
  groups: ReadonlyArray<ReadonlyArray<number>>
): Promise<Uint8Array[]> {
  if (groups.length === 0) {
    throw new Error('Provide at least one page group.');
  }
  const srcDoc = await loadPdfDocument(bytes);
  const outputs: Uint8Array[] = [];
  for (const group of groups) {
    outputs.push(await copySelectedPages(srcDoc, group));
  }
  return outputs;
}

/**
 * Splits 1..totalPages into fixed-size groups of N pages (the last group may be smaller).
 */
export function buildEveryNGroups(totalPages: number, n: number): number[][] {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    throw new Error('The PDF must have at least 1 page.');
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new Error('Pages per file must be at least 1.');
  }
  const groups: number[][] = [];
  for (let start = 1; start <= totalPages; start += n) {
    const end = Math.min(start + n - 1, totalPages);
    const group: number[] = [];
    for (let p = start; p <= end; p += 1) {
      group.push(p);
    }
    groups.push(group);
  }
  return groups;
}

/**
 * Splits 1..totalPages into one single-page group per page.
 */
export function buildSinglePageGroups(totalPages: number): number[][] {
  return buildEveryNGroups(totalPages, 1);
}

/**
 * Builds the extracted single-PDF filename, falling back to -extracted.pdf if > 60 chars.
 */
export function formatExtractFilename(
  originalName: string,
  rangeText: string
): string {
  const cleanName = originalName.trim() || 'document.pdf';
  const lastSlash = Math.max(cleanName.lastIndexOf('/'), cleanName.lastIndexOf('\\'));
  const baseName = lastSlash >= 0 ? cleanName.slice(lastSlash + 1) : cleanName;
  const stemDot = baseName.lastIndexOf('.');
  const stem = stemDot > 0 ? baseName.slice(0, stemDot) : baseName || 'document';

  const cleanRange = rangeText
    .trim()
    .replace(/\s*,\s*/g, '_')
    .replace(/\s+/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '');

  if (cleanRange) {
    const candidate = `${stem}-pages-${cleanRange}.pdf`;
    if (candidate.length <= 60) {
      return candidate;
    }
  }
  return `${stem}-extracted.pdf`;
}
