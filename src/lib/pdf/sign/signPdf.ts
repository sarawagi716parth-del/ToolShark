import { degrees, rgb, StandardFonts } from 'pdf-lib';
import { loadPdfDocument, saveCleanPdf } from '../loadPdf';
import { type ScreenRect, screenRectToPdf } from './coords';

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * Formats a Date in "04 Dec 2026" style using local calendar fields.
 */
export function formatSignatureDate(date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT[date.getMonth()] ?? 'Jan';
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export interface SignaturePlacementSpec {
  id: string;
  pageNumber: number; // 1-based
  imageIndex: number;
  screenRect: ScreenRect;
  renderScale: number;
}

export interface DatePlacementSpec {
  id: string;
  pageNumber: number; // 1-based
  text: string;
  fontSize: number;
  screenRect: ScreenRect;
  renderScale: number;
}

export interface SignPdfPayload {
  images: Uint8Array[];
  signatures: SignaturePlacementSpec[];
  dates: DatePlacementSpec[];
}

/**
 * Stamps visual PNG signatures and optional date text onto PDF pages using pdf-lib,
 * mapping screen rectangles to rotated/cropped PDF page coordinates cleanly.
 */
export async function applySignaturesToPdf(
  pdfBytes: Uint8Array | ArrayBuffer,
  payload: SignPdfPayload
): Promise<Uint8Array> {
  if (payload.signatures.length === 0 && payload.dates.length === 0) {
    throw new Error('Place at least one signature or date before saving.');
  }

  const doc = await loadPdfDocument(pdfBytes);
  const pages = doc.getPages();

  const embeddedImages = await Promise.all(
    payload.images.map((bytes) => doc.embedPng(bytes))
  );

  for (const sig of payload.signatures) {
    const page = pages[sig.pageNumber - 1];
    const image = embeddedImages[sig.imageIndex];
    if (!page || !image) {
      throw new Error(`Invalid placement reference on page ${sig.pageNumber}.`);
    }

    const box = page.getCropBox();
    const rotation = page.getRotation().angle;
    const drawRect = screenRectToPdf(sig.screenRect, {
      boxX: box.x,
      boxY: box.y,
      boxWidth: box.width,
      boxHeight: box.height,
      rotation,
      scale: sig.renderScale,
    });

    page.drawImage(image, {
      x: drawRect.x,
      y: drawRect.y,
      width: drawRect.width,
      height: drawRect.height,
      rotate: degrees(drawRect.rotate),
    });
  }

  if (payload.dates.length > 0) {
    const helvetica = await doc.embedFont(StandardFonts.Helvetica);
    for (const dateItem of payload.dates) {
      const page = pages[dateItem.pageNumber - 1];
      if (!page) {
        throw new Error(`Invalid date placement on page ${dateItem.pageNumber}.`);
      }

      const box = page.getCropBox();
      const rotation = page.getRotation().angle;
      const adjustedHeight = Math.max(
        1,
        dateItem.screenRect.height - dateItem.fontSize * 0.25 * dateItem.renderScale
      );

      const drawRect = screenRectToPdf(
        {
          x: dateItem.screenRect.x,
          y: dateItem.screenRect.y,
          width: dateItem.screenRect.width,
          height: adjustedHeight,
        },
        {
          boxX: box.x,
          boxY: box.y,
          boxWidth: box.width,
          boxHeight: box.height,
          rotation,
          scale: dateItem.renderScale,
        }
      );

      page.drawText(dateItem.text, {
        x: drawRect.x,
        y: drawRect.y,
        size: dateItem.fontSize,
        font: helvetica,
        color: rgb(0.08, 0.09, 0.12),
        rotate: degrees(drawRect.rotate),
      });
    }
  }

  return saveCleanPdf(doc, { keepTitle: true });
}
