import { PDFDocument } from 'pdf-lib';
import { roundTo } from '../shared/number';
import { saveCleanPdf } from './loadPdf';

export type PdfPageSizePreset = 'a4' | 'letter' | 'fit';
export type PdfOrientationMode = 'auto' | 'portrait' | 'landscape';
export type PdfMarginPreset = 'none' | 'small' | 'large';

export interface ImagePlacement {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PreparedPdfImage {
  kind: 'jpg' | 'png';
  bytes: Uint8Array;
}

export interface ImagesToPdfOptions {
  pageSize: PdfPageSizePreset;
  orientation: PdfOrientationMode;
  margin: PdfMarginPreset;
}

export const A4_PORTRAIT_PT = { width: 595.28, height: 841.89 } as const;
export const LETTER_PORTRAIT_PT = { width: 612, height: 792 } as const;

export const MARGIN_PT: Record<PdfMarginPreset, number> = {
  none: 0,
  small: 20,
  large: 40,
};

/**
 * Resolves page dimensions in PDF points given size preset, orientation, and image size.
 */
export function computePageDimensions(
  pageSize: PdfPageSizePreset,
  orientation: PdfOrientationMode,
  imgW: number,
  imgH: number
): { width: number; height: number } {
  if (!Number.isFinite(imgW) || !Number.isFinite(imgH) || imgW <= 0 || imgH <= 0) {
    throw new Error('Image dimensions must be positive.');
  }

  if (pageSize === 'fit') {
    return { width: imgW, height: imgH };
  }

  const base = pageSize === 'letter' ? LETTER_PORTRAIT_PT : A4_PORTRAIT_PT;
  const resolvedOrientation =
    orientation === 'auto'
      ? imgW > imgH
        ? 'landscape'
        : 'portrait'
      : orientation;

  if (resolvedOrientation === 'landscape') {
    return { width: base.height, height: base.width };
  }
  return { width: base.width, height: base.height };
}

/**
 * Computes aspect-preserving image placement (bottom-left origin in PDF points)
 * centered inside page margins.
 */
export function computeImagePlacement(
  pageW: number,
  pageH: number,
  imgW: number,
  imgH: number,
  margin: number
): ImagePlacement {
  if (
    !Number.isFinite(pageW) ||
    !Number.isFinite(pageH) ||
    !Number.isFinite(imgW) ||
    !Number.isFinite(imgH) ||
    !Number.isFinite(margin) ||
    pageW <= 0 ||
    pageH <= 0 ||
    imgW <= 0 ||
    imgH <= 0 ||
    margin < 0
  ) {
    throw new Error('Invalid dimensions for PDF image placement.');
  }

  const availW = pageW - margin * 2;
  const availH = pageH - margin * 2;
  if (availW <= 0 || availH <= 0) {
    throw new Error('Page margins exceed the available page size.');
  }

  const scale = Math.min(availW / imgW, availH / imgH);
  const width = roundTo(imgW * scale, 4);
  const height = roundTo(imgH * scale, 4);
  const x = roundTo(margin + (availW - width) / 2, 4);
  const y = roundTo(margin + (availH - height) / 2, 4);

  return { x, y, width, height };
}

/**
 * Builds a single PDF containing all prepared JPG/PNG images in order.
 */
export async function buildPdfFromImages(
  images: ReadonlyArray<PreparedPdfImage>,
  options: ImagesToPdfOptions
): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error('Add at least 1 image to create a PDF.');
  }
  if (images.length > 100) {
    throw new Error('You can combine up to 100 images into one PDF at once.');
  }

  const doc = await PDFDocument.create();
  const requestedMargin = MARGIN_PT[options.margin];

  for (const item of images) {
    const embedded =
      item.kind === 'png'
        ? await doc.embedPng(item.bytes)
        : await doc.embedJpg(item.bytes);

    const { width: imgW, height: imgH } = embedded;
    const pageDims = computePageDimensions(
      options.pageSize,
      options.orientation,
      imgW,
      imgH
    );

    const effectiveMargin =
      options.pageSize === 'fit' &&
      (pageDims.width <= requestedMargin * 2 || pageDims.height <= requestedMargin * 2)
        ? 0
        : requestedMargin;

    const placement = computeImagePlacement(
      pageDims.width,
      pageDims.height,
      imgW,
      imgH,
      effectiveMargin
    );

    const page = doc.addPage([pageDims.width, pageDims.height]);
    page.drawImage(embedded, placement);
  }

  return saveCleanPdf(doc, { keepTitle: false });
}
