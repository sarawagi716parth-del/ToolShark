import { roundTo } from '../shared/number';

export const COMMON_PX_SIZES = [
  8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 96,
] as const;

export function formatCssUnit(value: number, unit: 'px' | 'rem' | 'vw'): string {
  const rounded = roundTo(value, 4);
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  return `${Number(safe.toFixed(4))}${unit}`;
}

export function pxToRem(px: number, baseFontSize = 16): string {
  if (!Number.isFinite(px) || !Number.isFinite(baseFontSize) || baseFontSize <= 0) {
    throw new Error('Base font size must be greater than 0.');
  }
  return formatCssUnit(px / baseFontSize, 'rem');
}

export function remToPx(rem: number, baseFontSize = 16): string {
  if (!Number.isFinite(rem) || !Number.isFinite(baseFontSize) || baseFontSize <= 0) {
    throw new Error('Base font size must be greater than 0.');
  }
  return formatCssUnit(rem * baseFontSize, 'px');
}

export function pxToVw(px: number, viewportWidth = 1440): string {
  if (!Number.isFinite(px) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    throw new Error('Viewport width must be greater than 0.');
  }
  return formatCssUnit((px / viewportWidth) * 100, 'vw');
}

export function vwToPx(vw: number, viewportWidth = 1440): string {
  if (!Number.isFinite(vw) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    throw new Error('Viewport width must be greater than 0.');
  }
  return formatCssUnit((vw / 100) * viewportWidth, 'px');
}

export interface CssScaleRow {
  px: number;
  rem: string;
  vw: string;
}

export function buildCommonCssScale(
  baseFontSize = 16,
  viewportWidth = 1440
): CssScaleRow[] {
  return COMMON_PX_SIZES.map((px) => ({
    px,
    rem: pxToRem(px, baseFontSize),
    vw: pxToVw(px, viewportWidth),
  }));
}
