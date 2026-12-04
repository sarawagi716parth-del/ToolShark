import { PASSWORD_PROTECTED_PDF_ERROR } from './loadPdf';
import { openPdfJsDocument } from './pdfjs';

export const OWNER_LOCKED_PDF_ERROR =
  "This PDF is locked against editing by its creator. It opens without a password, but ToolShark can't change locked PDFs yet. You can still turn its pages into images with PDF to JPG.";

async function defaultCanOpenWithoutPassword(bytes: ArrayBuffer): Promise<boolean> {
  try {
    const doc = await openPdfJsDocument(bytes);
    await doc.loadingTask.destroy();
    return true;
  } catch {
    return false;
  }
}

/**
 * Only when pdf-lib rejects a PDF as encrypted, lazily checks with pdf.js whether
 * it opens with an empty password (owner-locked only vs user-password protected).
 */
export async function resolvePdfErrorMessage(
  err: unknown,
  file: File | Blob,
  fallback: string,
  canOpenWithoutPassword: (bytes: ArrayBuffer) => Promise<boolean> = defaultCanOpenWithoutPassword
): Promise<string> {
  const message = err instanceof Error ? err.message : fallback;
  if (message !== PASSWORD_PROTECTED_PDF_ERROR) {
    return message;
  }
  try {
    const bytes = await file.arrayBuffer();
    if (await canOpenWithoutPassword(bytes)) {
      return OWNER_LOCKED_PDF_ERROR;
    }
  } catch {
    // Fall back to user-password message cleanly
  }
  return PASSWORD_PROTECTED_PDF_ERROR;
}
