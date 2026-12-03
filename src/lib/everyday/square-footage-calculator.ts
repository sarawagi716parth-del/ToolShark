import { assertFinite, roundTo } from '../shared/number';
import { SQM_PER_SQFT } from '../shared/units';

export type AreaShape = 'rectangle' | 'circle' | 'triangle';
export type LengthUnit = 'ft' | 'm';

export interface AreaShapeInput {
  shape: AreaShape;
  unit: LengthUnit;
  primary: number; // length, radius, or base
  secondary?: number; // width or height (not used for circle)
}

export interface AreaRowResult {
  sqFt: number;
  sqM: number;
}

export interface SquareFootageResult {
  rows: AreaRowResult[];
  totalSqFt: number;
  totalSqM: number;
}

export function calculateShapeArea(input: AreaShapeInput): AreaRowResult {
  const { shape, unit, primary, secondary } = input;
  if (!Number.isFinite(primary) || primary <= 0) {
    throw new Error('Dimensions must be greater than 0.');
  }

  let rawArea: number;
  if (shape === 'circle') {
    rawArea = Math.PI * primary * primary;
  } else {
    if (secondary === undefined || !Number.isFinite(secondary) || secondary <= 0) {
      throw new Error('Dimensions must be greater than 0.');
    }
    rawArea = shape === 'rectangle' ? primary * secondary : 0.5 * primary * secondary;
  }

  assertFinite(rawArea, 'Area');

  const sqFtRaw = assertFinite(
    unit === 'ft' ? rawArea : rawArea / SQM_PER_SQFT,
    'Area in sq ft'
  );
  const sqMRaw = assertFinite(
    unit === 'm' ? rawArea : rawArea * SQM_PER_SQFT,
    'Area in sq m'
  );

  return {
    sqFt: roundTo(sqFtRaw, 2),
    sqM: roundTo(sqMRaw, 2),
  };
}

export function calculateSquareFootage(
  inputs: AreaShapeInput[]
): SquareFootageResult {
  if (inputs.length === 0 || inputs.length > 10) {
    throw new Error('Provide between 1 and 10 shapes.');
  }

  let totalSqFtRaw = 0;
  let totalSqMRaw = 0;

  const rows: AreaRowResult[] = inputs.map((item) => {
    const row = calculateShapeArea(item);
    totalSqFtRaw = assertFinite(totalSqFtRaw + row.sqFt, 'Total area');
    totalSqMRaw = assertFinite(totalSqMRaw + row.sqM, 'Total area');
    return row;
  });

  return {
    rows,
    totalSqFt: roundTo(totalSqFtRaw, 2),
    totalSqM: roundTo(totalSqMRaw, 2),
  };
}
