import { assertFinite, roundTo } from '../shared/number';

export type BiologicalSex = 'male' | 'female';

export interface BmrResult {
  bmr: number;
  rawBmr: number;
}

export function calculateBmr(
  sex: BiologicalSex,
  age: number,
  weightKg: number,
  heightCm: number
): BmrResult {
  if (!Number.isFinite(age) || age < 15 || age > 100) {
    throw new Error('Age must be between 15 and 100 years.');
  }
  if (!Number.isFinite(weightKg) || weightKg < 2 || weightKg > 650) {
    throw new Error('Weight must be between 2 kg and 650 kg.');
  }
  if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 272) {
    throw new Error('Height must be between 50 cm and 272 cm.');
  }

  const offset = sex === 'male' ? 5 : -161;
  const rawBmr = assertFinite(
    10 * weightKg + 6.25 * heightCm - 5 * age + offset,
    'BMR'
  );

  return {
    bmr: roundTo(rawBmr, 0),
    rawBmr,
  };
}
