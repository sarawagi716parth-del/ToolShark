import { assertFinite } from '../shared/number';

export type ResizeFitMode = 'crop' | 'fit';

export interface ResizePreset {
  id: string;
  label: string;
  description: string;
  width: number;
  height: number;
}

export const RESIZE_PRESETS: ResizePreset[] = [
  {
    id: 'indian-passport-2x2',
    label: 'Indian passport photo (2 x 2 in)',
    description: '600 x 600 px at 300 DPI for 2 x 2 inch Indian passport/visa applications.',
    width: 600,
    height: 600,
  },
  {
    id: 'passport-35x45',
    label: 'Passport photo (35 x 45 mm)',
    description: '413 x 531 px at 300 DPI for standard 35 x 45 mm passport photos.',
    width: 413,
    height: 531,
  },
  {
    id: 'exam-photo',
    label: 'Exam form photo',
    description: '200 x 230 px standard portrait size for online exam portals.',
    width: 200,
    height: 230,
  },
  {
    id: 'exam-signature',
    label: 'Exam form signature',
    description: '140 x 60 px compact signature strip for exam application forms.',
    width: 140,
    height: 60,
  },
  {
    id: 'square',
    label: 'Square (1080 x 1080)',
    description: '1080 x 1080 px high-resolution square for profiles and feeds.',
    width: 1080,
    height: 1080,
  },
];

export interface DrawRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

export function computeAspectLockedHeight(
  origWidth: number,
  origHeight: number,
  targetWidth: number
): number {
  if (origWidth <= 0 || origHeight <= 0 || targetWidth <= 0) {
    throw new Error('Dimensions must be greater than 0.');
  }
  return Math.max(
    1,
    Math.round(assertFinite((targetWidth * origHeight) / origWidth, 'Height'))
  );
}

export function computeAspectLockedWidth(
  origWidth: number,
  origHeight: number,
  targetHeight: number
): number {
  if (origWidth <= 0 || origHeight <= 0 || targetHeight <= 0) {
    throw new Error('Dimensions must be greater than 0.');
  }
  return Math.max(
    1,
    Math.round(assertFinite((targetHeight * origWidth) / origHeight, 'Width'))
  );
}

export function computePercentageDimensions(
  origWidth: number,
  origHeight: number,
  percent: number
): { width: number; height: number } {
  if (origWidth <= 0 || origHeight <= 0 || percent <= 0) {
    throw new Error('Dimensions and percentage must be greater than 0.');
  }
  const factor = percent / 100;
  return {
    width: Math.max(1, Math.round(assertFinite(origWidth * factor, 'Width'))),
    height: Math.max(1, Math.round(assertFinite(origHeight * factor, 'Height'))),
  };
}

/**
 * Computes centre-crop source rectangle to fill dstW x dstH without distortion.
 */
export function computeCropToFillRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): DrawRect {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    throw new Error('Image dimensions must be greater than 0.');
  }
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcRatio > dstRatio) {
    sw = Math.round(srcH * dstRatio);
    sx = Math.round((srcW - sw) / 2);
  } else if (srcRatio < dstRatio) {
    sh = Math.round(srcW / dstRatio);
    sy = Math.round((srcH - sh) / 2);
  }

  return { sx, sy, sw, sh, dx: 0, dy: 0, dw: dstW, dh: dstH };
}

/**
 * Computes destination rectangle and offsets to fit inside dstW x dstH with padding.
 */
export function computeFitInsideRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): DrawRect {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    throw new Error('Image dimensions must be greater than 0.');
  }
  const scale = Math.min(dstW / srcW, dstH / srcH);
  const dw = Math.max(1, Math.round(srcW * scale));
  const dh = Math.max(1, Math.round(srcH * scale));
  const dx = Math.round((dstW - dw) / 2);
  const dy = Math.round((dstH - dh) / 2);

  return { sx: 0, sy: 0, sw: srcW, sh: srcH, dx, dy, dw, dh };
}

export interface DownscaleStep {
  width: number;
  height: number;
}

/**
 * Computes progressive 50% downscaling steps whenever an image is shrunk
 * to less than half its source dimensions, ending at exact dstW x dstH.
 */
export function computeDownscaleSteps(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): DownscaleStep[] {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    throw new Error('Image dimensions must be greater than 0.');
  }

  const steps: DownscaleStep[] = [];
  let currW = Math.round(srcW);
  let currH = Math.round(srcH);
  const targetW = Math.round(dstW);
  const targetH = Math.round(dstH);

  while (true) {
    const nextW = Math.round(currW / 2);
    const nextH = Math.round(currH / 2);
    if (
      nextW >= targetW &&
      nextH >= targetH &&
      (nextW > targetW || nextH > targetH)
    ) {
      steps.push({ width: nextW, height: nextH });
      currW = nextW;
      currH = nextH;
    } else {
      break;
    }
  }

  steps.push({ width: targetW, height: targetH });
  return steps;
}
