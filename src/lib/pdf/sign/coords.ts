import { normalizeRotation, type QuarterTurn } from '../rotate';

export interface ScreenRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfRenderInfo {
  /** Unrotated visible page box width in PDF points (CropBox if present, else MediaBox). */
  boxWidth: number;
  /** Unrotated visible page box height in PDF points. */
  boxHeight: number;
  /** Bottom-left X origin of the CropBox/MediaBox in PDF points (defaults to 0). */
  boxX?: number;
  /** Bottom-left Y origin of the CropBox/MediaBox in PDF points (defaults to 0). */
  boxY?: number;
  /** Page /Rotate angle in degrees (0, 90, 180, or 270). */
  rotation: number;
  /** Render scale (CSS pixels per PDF point). */
  scale: number;
}

export interface PdfDrawRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: QuarterTurn;
}

/**
 * Converts a rectangle in rendered screen CSS pixels (top-left origin) to pdf-lib
 * unrotated page coordinates (bottom-left origin + page /Rotate + CropBox offset),
 * returning { x, y, width, height, rotate } so drawn signatures match the visual spot
 * and appear upright to the viewer across 0, 90, 180, and 270 page rotations.
 */
export function screenRectToPdf(
  rect: ScreenRect,
  renderInfo: PdfRenderInfo
): PdfDrawRect {
  if (
    !Number.isFinite(rect.x) ||
    !Number.isFinite(rect.y) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    throw new Error('Screen rectangle coordinates must be finite with positive size.');
  }
  if (
    !Number.isFinite(renderInfo.boxWidth) ||
    !Number.isFinite(renderInfo.boxHeight) ||
    !Number.isFinite(renderInfo.scale) ||
    renderInfo.boxWidth <= 0 ||
    renderInfo.boxHeight <= 0 ||
    renderInfo.scale <= 0
  ) {
    throw new Error('Render box dimensions and scale must be positive numbers.');
  }

  const boxX = renderInfo.boxX ?? 0;
  const boxY = renderInfo.boxY ?? 0;
  const boxW = renderInfo.boxWidth;
  const boxH = renderInfo.boxHeight;
  const rot = normalizeRotation(renderInfo.rotation);

  const dx = rect.x / renderInfo.scale;
  const dy = rect.y / renderInfo.scale;
  const dw = rect.width / renderInfo.scale;
  const dh = rect.height / renderInfo.scale;

  switch (rot) {
    case 0:
      return {
        x: boxX + dx,
        y: boxY + boxH - (dy + dh),
        width: dw,
        height: dh,
        rotate: 0,
      };
    case 90:
      return {
        x: boxX + dy + dh,
        y: boxY + dx,
        width: dw,
        height: dh,
        rotate: 90,
      };
    case 180:
      return {
        x: boxX + boxW - dx,
        y: boxY + dy + dh,
        width: dw,
        height: dh,
        rotate: 180,
      };
    case 270:
      return {
        x: boxX + boxW - (dy + dh),
        y: boxY + boxH - dx,
        width: dw,
        height: dh,
        rotate: 270,
      };
  }
}
