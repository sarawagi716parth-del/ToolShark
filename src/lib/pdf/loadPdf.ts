import {
  EncryptedPDFError,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRef,
} from 'pdf-lib';
import { formatBytes } from '../shared/files';

export const PDF_MAX_FILE_MB = 200;
export const PDF_MAX_FILE_BYTES = PDF_MAX_FILE_MB * 1024 * 1024;
export const PDF_MAX_TOTAL_MB = 500;
export const PDF_MAX_TOTAL_BYTES = PDF_MAX_TOTAL_MB * 1024 * 1024;
export const PDF_LARGE_WARNING_MB = 50;

export const PASSWORD_PROTECTED_PDF_ERROR =
  'This PDF is password-protected. Remove the password first, then try again.';
export const INVALID_PDF_ERROR = "This file doesn't look like a valid PDF.";

/**
 * Validates per-file (200 MB) and combined job (500 MB) size limits for PDF operations.
 */
export function validatePdfFileSizes(
  files: ReadonlyArray<{ name: string; size: number }>,
  existingBytes = 0
): string | null {
  let total = Number.isFinite(existingBytes) && existingBytes > 0 ? existingBytes : 0;
  for (const file of files) {
    if (!Number.isFinite(file.size) || file.size <= 0) {
      return `"${file.name}" is empty.`;
    }
    if (file.size > PDF_MAX_FILE_BYTES) {
      return `"${file.name}" is ${formatBytes(file.size)}, above the ${PDF_MAX_FILE_MB} MB per-file limit.`;
    }
    total += file.size;
  }
  if (total > PDF_MAX_TOTAL_BYTES) {
    return `Total upload size (${formatBytes(total)}) exceeds the ${PDF_MAX_TOTAL_MB} MB per-job limit.`;
  }
  return null;
}

/**
 * Loads a PDF with pdf-lib and maps encryption / parse failures to user-facing messages.
 * Never bypasses encryption.
 */
export async function loadPdfDocument(
  bytes: Uint8Array | ArrayBuffer
): Promise<PDFDocument> {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (data.byteLength === 0) {
    throw new Error(INVALID_PDF_ERROR);
  }
  try {
    return await PDFDocument.load(data, { updateMetadata: false });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (err instanceof EncryptedPDFError || /encrypt/i.test(msg)) {
      throw new Error(PASSWORD_PROTECTED_PDF_ERROR);
    }
    throw new Error(INVALID_PDF_ERROR);
  }
}

export interface PdfMetadataOptions {
  keepTitle?: boolean;
  title?: string;
}

/**
 * Stamps ToolShark as Producer and Creator while stripping identifying metadata
 * (Author, Subject, Keywords, and Title on multi-file outputs).
 */
export function sanitizePdfMetadata(
  doc: PDFDocument,
  options: PdfMetadataOptions = {}
): void {
  const existingInfo = doc.context.lookupMaybe(
    doc.context.trailerInfo.Info,
    PDFDict
  );
  if (existingInfo) {
    existingInfo.delete(PDFName.of('Author'));
    existingInfo.delete(PDFName.of('Subject'));
    existingInfo.delete(PDFName.of('Keywords'));
    if (!options.keepTitle) {
      existingInfo.delete(PDFName.of('Title'));
    }
  }

  // Strip catalog XMP /Metadata stream (often duplicates Author and CreatorTool)
  const metadataRef = doc.catalog.get(PDFName.of('Metadata'));
  doc.catalog.delete(PDFName.of('Metadata'));
  if (metadataRef instanceof PDFRef) {
    doc.context.delete(metadataRef);
  }

  if (options.keepTitle && options.title && options.title.trim()) {
    doc.setTitle(options.title.trim());
  }

  doc.setProducer('ToolShark');
  doc.setCreator('ToolShark');
}

/**
 * Applies ToolShark metadata rules and serializes the PDF bytes.
 */
export async function saveCleanPdf(
  doc: PDFDocument,
  options: PdfMetadataOptions = {}
): Promise<Uint8Array> {
  sanitizePdfMetadata(doc, options);
  return doc.save();
}
