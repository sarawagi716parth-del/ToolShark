import { roundTo } from '../shared/number';

export type RoiPeriodUnit = 'years' | 'months';

export interface RoiResult {
  roiPct: number;
  gainOrLoss: number;
  annualizedRoiPct: number;
  years: number;
}

export function calculateRoi(
  invested: number,
  returned: number,
  periodValue: number,
  periodUnit: RoiPeriodUnit = 'years'
): RoiResult {
  if (!Number.isFinite(invested) || invested <= 0) {
    throw new Error('Amount invested must be greater than 0.');
  }
  if (!Number.isFinite(returned) || returned < 0) {
    throw new Error('Amount returned cannot be negative.');
  }
  if (!Number.isFinite(periodValue) || periodValue <= 0) {
    throw new Error('Investment period must be greater than 0.');
  }

  const years = periodUnit === 'months' ? periodValue / 12 : periodValue;
  const gainOrLoss = returned - invested;
  const roiPct = (gainOrLoss / invested) * 100;
  const ratio = returned / invested;
  const annualizedRoiPct =
    ratio === 0 ? -100 : (ratio ** (1 / years) - 1) * 100;

  return {
    roiPct: roundTo(roiPct, 2),
    gainOrLoss: roundTo(gainOrLoss, 2),
    annualizedRoiPct: roundTo(annualizedRoiPct, 2),
    years: roundTo(years, 4),
  };
}
