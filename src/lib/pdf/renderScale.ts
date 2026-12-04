export const PDF_MAX_RENDER_PIXELS = 16_000_000;

export interface RenderScaleResult {
  scale: number;
  pixelWidth: number;
  pixelHeight: number;
  reduced: boolean;
}

/**
 * Computes the pdf.js viewport render scale for a page at target DPI while
 * capping total pixel count at maxPixels (default 16,000,000 for mobile safety).
 */
export function computeRenderScale(
  pageWidthPt: number,
  pageHeightPt: number,
  dpi: number,
  maxPixels = PDF_MAX_RENDER_PIXELS
): RenderScaleResult {
  if (
    !Number.isFinite(pageWidthPt) ||
    !Number.isFinite(pageHeightPt) ||
    !Number.isFinite(dpi) ||
    !Number.isFinite(maxPixels) ||
    pageWidthPt <= 0 ||
    pageHeightPt <= 0 ||
    dpi <= 0 ||
    maxPixels < 1
  ) {
    throw new Error('Page dimensions, DPI, and pixel cap must be positive numbers.');
  }

  const requestedScale = dpi / 72;
  const reqW = pageWidthPt * requestedScale;
  const reqH = pageHeightPt * requestedScale;

  if (reqW * reqH <= maxPixels) {
    return {
      scale: requestedScale,
      pixelWidth: Math.max(1, Math.round(reqW)),
      pixelHeight: Math.max(1, Math.round(reqH)),
      reduced: false,
    };
  }

  const maxScale = Math.sqrt(maxPixels / (pageWidthPt * pageHeightPt));
  const pixelWidth = Math.max(1, Math.floor(pageWidthPt * maxScale));
  const pixelHeight = Math.max(1, Math.floor(pageHeightPt * maxScale));

  return {
    scale: maxScale,
    pixelWidth,
    pixelHeight,
    reduced: true,
  };
}
