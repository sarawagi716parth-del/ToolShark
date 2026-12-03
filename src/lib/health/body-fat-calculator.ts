import { assertFinite, roundTo } from '../shared/number';
import { kgToLb } from '../shared/units';
import { type BiologicalSex } from './bmr-calculator';

export type BodyFatCategory =
  | 'Essential fat'
  | 'Athletes'
  | 'Fitness'
  | 'Average'
  | 'Obese';

export interface BodyFatInput {
  sex: BiologicalSex;
  heightCm: number;
  neckCm: number;
  waistCm: number;
  hipCm?: number;
  weightKg?: number;
}

export interface BodyFatResult {
  bodyFatPct: number;
  category: BodyFatCategory;
  fatMassKg: number | null;
  leanMassKg: number | null;
  fatMassLb: number | null;
  leanMassLb: number | null;
}

export function getBodyFatCategory(
  pct: number,
  sex: BiologicalSex
): BodyFatCategory {
  if (sex === 'male') {
    if (pct < 6) return 'Essential fat';
    if (pct < 14) return 'Athletes';
    if (pct < 18) return 'Fitness';
    if (pct < 25) return 'Average';
    return 'Obese';
  }
  if (pct < 14) return 'Essential fat';
  if (pct < 21) return 'Athletes';
  if (pct < 25) return 'Fitness';
  if (pct < 32) return 'Average';
  return 'Obese';
}

export function calculateBodyFat(input: BodyFatInput): BodyFatResult {
  const { sex, heightCm, neckCm, waistCm, hipCm, weightKg } = input;

  if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 272) {
    throw new Error('Height must be between 50 cm and 272 cm.');
  }
  if (!Number.isFinite(neckCm) || neckCm <= 0) {
    throw new Error('Neck circumference must be greater than 0.');
  }
  if (!Number.isFinite(waistCm) || waistCm <= 0) {
    throw new Error('Waist circumference must be greater than 0.');
  }
  if (weightKg !== undefined) {
    if (!Number.isFinite(weightKg) || weightKg < 2 || weightKg > 650) {
      throw new Error('Weight must be between 2 kg and 650 kg.');
    }
  }

  let rawPct: number;
  if (sex === 'male') {
    if (waistCm <= neckCm) {
      throw new Error('Waist circumference must be greater than neck circumference.');
    }
    const denom =
      1.0324 -
      0.19077 * Math.log10(waistCm - neckCm) +
      0.15456 * Math.log10(heightCm);
    rawPct = 495 / denom - 450;
  } else {
    if (hipCm === undefined || !Number.isFinite(hipCm) || hipCm <= 0) {
      throw new Error('Hip circumference must be greater than 0.');
    }
    if (waistCm + hipCm <= neckCm) {
      throw new Error('Waist plus hip must be greater than neck circumference.');
    }
    const denom =
      1.29579 -
      0.35004 * Math.log10(waistCm + hipCm - neckCm) +
      0.221 * Math.log10(heightCm);
    rawPct = 495 / denom - 450;
  }

  assertFinite(rawPct, 'Body fat percentage');

  if (rawPct < 2 || rawPct > 60) {
    throw new Error("These measurements don't look right. Please check them.");
  }

  const bodyFatPct = roundTo(rawPct, 1);

  let fatMassKg: number | null = null;
  let leanMassKg: number | null = null;
  let fatMassLb: number | null = null;
  let leanMassLb: number | null = null;

  if (weightKg !== undefined) {
    const rawFatKg = assertFinite((rawPct / 100) * weightKg, 'Fat mass');
    const rawLeanKg = assertFinite(weightKg - rawFatKg, 'Lean mass');
    fatMassKg = roundTo(rawFatKg, 1);
    leanMassKg = roundTo(rawLeanKg, 1);
    fatMassLb = roundTo(kgToLb(rawFatKg), 1);
    leanMassLb = roundTo(kgToLb(rawLeanKg), 1);
  }

  return {
    bodyFatPct,
    category: getBodyFatCategory(rawPct, sex),
    fatMassKg,
    leanMassKg,
    fatMassLb,
    leanMassLb,
  };
}
