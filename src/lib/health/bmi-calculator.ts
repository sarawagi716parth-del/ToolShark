import { assertFinite, roundTo } from '../shared/number';
import { kgToLb } from '../shared/units';

export type BmiCategory =
  | 'Underweight'
  | 'Normal'
  | 'Overweight'
  | 'Obese';

export interface BmiResult {
  bmi: number;
  category: BmiCategory;
  healthyMinKg: number;
  healthyMaxKg: number;
  healthyMinLb: number;
  healthyMaxLb: number;
}

export function getBmiCategory(
  bmi: number,
  useAsianCutoffs = false
): BmiCategory {
  if (bmi < 18.5) return 'Underweight';
  if (useAsianCutoffs) {
    if (bmi < 23) return 'Normal';
    if (bmi < 25) return 'Overweight';
    return 'Obese';
  }
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

export function calculateBmi(
  weightKg: number,
  heightCm: number,
  useAsianCutoffs = false
): BmiResult {
  if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 272) {
    throw new Error('Height must be between 50 cm and 272 cm.');
  }
  if (!Number.isFinite(weightKg) || weightKg < 2 || weightKg > 650) {
    throw new Error('Weight must be between 2 kg and 650 kg.');
  }

  const heightM = heightCm / 100;
  const rawBmi = assertFinite(weightKg / (heightM * heightM), 'BMI');
  const bmi = roundTo(rawBmi, 1);

  const maxHealthyBmi = useAsianCutoffs ? 22.9 : 24.9;
  const minKgRaw = assertFinite(18.5 * heightM * heightM, 'Minimum healthy weight');
  const maxKgRaw = assertFinite(
    maxHealthyBmi * heightM * heightM,
    'Maximum healthy weight'
  );

  return {
    bmi,
    category: getBmiCategory(rawBmi, useAsianCutoffs),
    healthyMinKg: roundTo(minKgRaw, 1),
    healthyMaxKg: roundTo(maxKgRaw, 1),
    healthyMinLb: roundTo(kgToLb(minKgRaw), 1),
    healthyMaxLb: roundTo(kgToLb(maxKgRaw), 1),
  };
}
