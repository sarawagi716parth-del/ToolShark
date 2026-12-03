import { assertFinite, roundTo } from '../shared/number';

export type PaintUnit = 'metric' | 'imperial';

export interface PaintInput {
  unit: PaintUnit;
  length: number;
  width: number;
  height: number;
  doors: number;
  windows: number;
  coats: number;
  coverage: number;
}

export interface PaintResult {
  wallArea: number;
  paintNeeded: number;
  buyAmount: number;
}

export function calculatePaint(input: PaintInput): PaintResult {
  const { unit, length, width, height, doors, windows, coats, coverage } =
    input;

  if (!Number.isFinite(length) || length <= 0) {
    throw new Error('Room length must be greater than 0.');
  }
  if (!Number.isFinite(width) || width <= 0) {
    throw new Error('Room width must be greater than 0.');
  }
  if (!Number.isFinite(height) || height <= 0) {
    throw new Error('Wall height must be greater than 0.');
  }
  if (!Number.isFinite(doors) || !Number.isInteger(doors) || doors < 0) {
    throw new Error('Number of doors must be 0 or a positive whole number.');
  }
  if (!Number.isFinite(windows) || !Number.isInteger(windows) || windows < 0) {
    throw new Error('Number of windows must be 0 or a positive whole number.');
  }
  if (!Number.isFinite(coats) || !Number.isInteger(coats) || coats < 1) {
    throw new Error('Number of coats must be at least 1.');
  }
  if (!Number.isFinite(coverage) || coverage <= 0) {
    throw new Error('Paint coverage must be greater than 0.');
  }

  const doorArea = unit === 'metric' ? 1.9 : 21;
  const windowArea = unit === 'metric' ? 1.5 : 15;

  const grossArea = assertFinite(2 * (length + width) * height, 'Wall area');
  const deductions = assertFinite(
    doors * doorArea + windows * windowArea,
    'Openings area'
  );
  const wallAreaRaw = assertFinite(grossArea - deductions, 'Paintable wall area');

  if (wallAreaRaw <= 0) {
    throw new Error('Doors and windows take up all the wall area.');
  }

  const paintNeededRaw = assertFinite(
    (wallAreaRaw * coats) / coverage,
    'Paint needed'
  );
  const buyAmount = assertFinite(
    Math.ceil(paintNeededRaw - 1e-12),
    'Paint to buy'
  );

  return {
    wallArea: roundTo(wallAreaRaw, 2),
    paintNeeded: roundTo(paintNeededRaw, 2),
    buyAmount,
  };
}
