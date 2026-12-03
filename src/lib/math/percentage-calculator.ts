import { assertFinite, roundTo } from '../shared/number';

export interface PercentageChangeResult {
  changePct: number;
  absoluteChange: number;
  direction: 'increase' | 'decrease' | 'no-change';
}

export function calculatePercentOf(percent: number, total: number): number {
  if (!Number.isFinite(percent) || !Number.isFinite(total)) {
    throw new Error('Inputs must be finite numbers.');
  }
  return roundTo(assertFinite((percent / 100) * total, 'Result'), 4);
}

export function calculateWhatPercentOf(part: number, whole: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(whole)) {
    throw new Error('Inputs must be finite numbers.');
  }
  if (whole === 0) {
    throw new Error('Total value cannot be zero.');
  }
  return roundTo(assertFinite((part / whole) * 100, 'Percentage'), 2);
}

export function calculatePercentageChange(
  fromValue: number,
  toValue: number
): PercentageChangeResult {
  if (!Number.isFinite(fromValue) || !Number.isFinite(toValue)) {
    throw new Error('Inputs must be finite numbers.');
  }
  if (fromValue === 0) {
    throw new Error("A change from zero can't be expressed as a percentage.");
  }
  const absoluteChange = assertFinite(toValue - fromValue, 'Absolute change');
  const changePct = assertFinite(
    (absoluteChange / Math.abs(fromValue)) * 100,
    'Percentage change'
  );
  const roundedPct = roundTo(changePct, 2);
  const direction =
    roundedPct > 0 ? 'increase' : roundedPct < 0 ? 'decrease' : 'no-change';

  return {
    changePct: roundedPct,
    absoluteChange: roundTo(absoluteChange, 4),
    direction,
  };
}
