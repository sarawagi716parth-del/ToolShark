import { describe, expect, it } from 'vitest';
import { feetInchesToCm, lbToKg } from '../shared/units';
import { calculateCalories } from './calorie-calculator';

describe('calorie-calculator', () => {
  it('computes TDEE and targets from BMR and activity level', () => {
    const res = calculateCalories('male', 30, 70, 175, 'moderate');
    expect(res.bmr).toBe(1649);
    expect(res.tdee).toBe(2556);
    const loss = res.targets.find((t) => t.id === 'loss');
    expect(loss?.calories).toBe(2056);
    expect(loss?.belowSafeMinimum).toBe(false);
  });

  it('flags loss targets below safe minimums (1500 male / 1200 female)', () => {
    const smallFemale = calculateCalories('female', 40, 50, 155, 'sedentary');
    const fastLoss = smallFemale.targets.find((t) => t.id === 'fast-loss');
    expect(fastLoss).toBeDefined();
    expect(fastLoss!.calories).toBeLessThan(1200);
    expect(fastLoss!.belowSafeMinimum).toBe(true);

    const smallMale = calculateCalories('male', 40, 60, 165, 'sedentary');
    const maleFastLoss = smallMale.targets.find((t) => t.id === 'fast-loss');
    expect(maleFastLoss!.calories).toBeLessThan(1500);
    expect(maleFastLoss!.belowSafeMinimum).toBe(true);
  });

  it('matches across metric and imperial inputs', () => {
    const m = calculateCalories('female', 28, 60, 165.1, 'light');
    const imp = calculateCalories(
      'female',
      28,
      lbToKg(60 / 0.45359237),
      feetInchesToCm(5, 5),
      'light'
    );
    expect(imp.tdee).toBe(m.tdee);
  });
});
