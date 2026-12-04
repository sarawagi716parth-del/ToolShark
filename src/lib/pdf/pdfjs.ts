import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { INVALID_PDF_ERROR, PASSWORD_PROTECTED_PDF_ERROR } from './loadPdf';

export type PdfJsModule = typeof import('pdfjs-dist');
export type PdfJsDocument = PDFDocumentProxy;
export type PdfJsPage = PDFPageProxy;

let pdfJsPromise: Promise<PdfJsModule> | null = null;
let workerConfigured = false;

/**
 * Dynamically loads pdfjs-dist and configures the bundled module worker once.
 * Never loads scripts or assets from external origins.
 */
export async function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsPromise) {
    pdfJsPromise = import('pdfjs-dist');
  }
  const pdfjs = await pdfJsPromise;
  if (!workerConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
    workerConfigured = true;
  }
  return pdfjs;
}

/**
 * Opens a PDF byte buffer with pdf.js using local /pdfjs/ assets (cmaps, standard fonts, wasm, iccs).
 */
export async function openPdfJsDocument(
  bytes: Uint8Array | ArrayBuffer
): Promise<PdfJsDocument> {
  const pdfjs = await loadPdfJs();
  const data =
    bytes instanceof Uint8Array
      ? new Uint8Array(bytes)
      : new Uint8Array(bytes.slice(0));

  try {
    const loadingTask = pdfjs.getDocument({
      data,
      cMapUrl: '/pdfjs/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/pdfjs/standard_fonts/',
      wasmUrl: '/pdfjs/wasm/',
      iccUrl: '/pdfjs/iccs/',
    });
    return await loadingTask.promise;
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const msg = err instanceof Error ? err.message : '';
    if (name === 'PasswordException' || /password/i.test(msg)) {
      throw new Error(PASSWORD_PROTECTED_PDF_ERROR);
    }
    throw new Error(INVALID_PDF_ERROR);
  }
}

export interface PdfRenderTaskHandle {
  cancel: () => void;
  promise: Promise<void>;
}

/**
 * Renders a pdf.js page onto a white-backed canvas and tracks cleanup.
 */
export async function renderPdfJsPage(
  page: PdfJsPage,
  canvas: HTMLCanvasElement,
  scale: number,
  onTaskCreated?: (task: PdfRenderTaskHandle) => void
): Promise<void> {
  const viewport = page.getViewport({ scale });
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context to render PDF page.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const task = page.render({
    canvasContext: ctx,
    canvas,
    viewport,
  });
  onTaskCreated?.(task);
  await task.promise;
}
