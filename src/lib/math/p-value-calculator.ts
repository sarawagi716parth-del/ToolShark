import { assertFinite, roundTo } from '../shared/number';
import { normalCdf, studentTCdf } from './distributions';

export type PValueTestType = 'z' | 't';
export type PValueTail = 'left' | 'right' | 'two-tailed';

export interface PValueResult {
  pValue: number;
  significantAt05: boolean;
}

export function calculatePValue(
  testType: PValueTestType,
  score: number,
  tail: PValueTail,
  df?: number
): PValueResult {
  if (!Number.isFinite(score)) {
    throw new Error('Test score must be a finite number.');
  }

  let cdf: number;
  if (testType === 'z') {
    cdf = normalCdf(score);
  } else {
    if (df === undefined || !Number.isFinite(df) || df < 1) {
      throw new Error('Degrees of freedom must be at least 1.');
    }
    cdf = studentTCdf(score, df);
  }

  assertFinite(cdf, 'Distribution value');

  let rawP: number;
  switch (tail) {
    case 'left':
      rawP = cdf;
      break;
    case 'right':
      rawP = 1 - cdf;
      break;
    case 'two-tailed':
      rawP = Math.min(1, 2 * Math.min(cdf, 1 - cdf));
      break;
  }

  const clamped = Math.min(1, Math.max(0, assertFinite(rawP, 'p-value')));
  return {
    pValue: roundTo(clamped, 4),
    significantAt05: clamped < 0.05,
  };
}
