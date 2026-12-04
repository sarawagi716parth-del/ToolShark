import { degrees } from 'pdf-lib';
import { loadPdfDocument, saveCleanPdf } from './loadPdf';

export type QuarterTurn = 0 | 90 | 180 | 270;

/**
 * Normalizes any degree offset to 0, 90, 180, or 270 degrees.
 */
export function normalizeRotation(deg: number): QuarterTurn {
  if (!Number.isFinite(deg)) {
    throw new Error('Rotation angle must be a finite number.');
  }
  const snapped = Math.round(deg / 90) * 90;
  const mod = ((snapped % 360) + 360) % 360;
  return (mod === 0 ? 0 : mod) as QuarterTurn;
}

/**
 * Adds per-page delta rotations (indexed by 0-based page index) to each page's
 * existing rotation using pdf-lib's lossless page.setRotation(degrees(...)).
 */
export async function rotatePdfPages(
  bytes: Uint8Array | ArrayBuffer,
  deltaByPageIndex: ReadonlyArray<number> | Record<number, number>
): Promise<Uint8Array> {
  const doc = await loadPdfDocument(bytes);
  const pages = doc.getPages();

  for (let i = 0; i < pages.length; i += 1) {
    const rawDelta = Array.isArray(deltaByPageIndex)
      ? deltaByPageIndex[i]
      : (deltaByPageIndex as Record<number, number>)[i];
    const delta = typeof rawDelta === 'number' && Number.isFinite(rawDelta) ? rawDelta : 0;
    if (delta === 0) continue;

    const page = pages[i];
    const existing = page.getRotation().angle;
    const nextAngle = normalizeRotation(existing + delta);
    page.setRotation(degrees(nextAngle));
  }

  return saveCleanPdf(doc, { keepTitle: true });
}
