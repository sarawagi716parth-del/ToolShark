import { assertFinite, roundTo } from '../shared/number';
import { studentTInv } from './distributions';

export type ConfidenceLevel = 90 | 95 | 99;

export interface ConfidenceIntervalResult {
  lower: number;
  upper: number;
  marginOfError: number;
  tStar: number;
  degreesOfFreedom: number;
}

export function calculateConfidenceInterval(
  mean: number,
  stdDev: number,
  sampleSize: number,
  confidenceLevel: ConfidenceLevel
): ConfidenceIntervalResult {
  if (!Number.isFinite(mean)) {
    throw new Error('Sample mean must be a finite number.');
  }
  if (!Number.isFinite(stdDev) || stdDev < 0) {
    throw new Error('Standard deviation cannot be negative.');
  }
  if (
    !Number.isFinite(sampleSize) ||
    !Number.isInteger(sampleSize) ||
    sampleSize < 2
  ) {
    throw new Error('Sample size must be a whole number of at least 2.');
  }
  if (confidenceLevel !== 90 && confidenceLevel !== 95 && confidenceLevel !== 99) {
    throw new Error('Confidence level must be 90, 95, or 99.');
  }

  const degreesOfFreedom = sampleSize - 1;
  const alpha = 1 - confidenceLevel / 100;
  const tStarRaw = assertFinite(
    studentTInv(1 - alpha / 2, degreesOfFreedom),
    'Critical value t*'
  );
  const marginRaw = assertFinite(
    (tStarRaw * stdDev) / Math.sqrt(sampleSize),
    'Margin of error'
  );
  const lowerRaw = assertFinite(mean - marginRaw, 'Lower bound');
  const upperRaw = assertFinite(mean + marginRaw, 'Upper bound');

  return {
    lower: roundTo(lowerRaw, 2),
    upper: roundTo(upperRaw, 2),
    marginOfError: roundTo(marginRaw, 2),
    tStar: roundTo(tStarRaw, 4),
    degreesOfFreedom,
  };
}
