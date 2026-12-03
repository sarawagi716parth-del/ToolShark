import { describe, expect, it } from 'vitest';
import { feetInchesToCm, lbToKg } from '../shared/units';
import { calculateBmr } from './bmr-calculator';

describe('bmr-calculator', () => {
  it('computes Mifflin-St Jeor BMR for male and female', () => {
    const male = calculateBmr('male', 30, 70, 175);
    expect(male.rawBmr).toBe(1648.75);
    expect(male.bmr).toBe(1649);

    const female = calculateBmr('female', 25, 60, 165);
    expect(female.rawBmr).toBe(1345.25);
    expect(female.bmr).toBe(1345);
  });

  it('produces matching BMR for metric and imperial equivalents', () => {
    const metric = calculateBmr('male', 30, 70, 175.26);
    const imperial = calculateBmr(
      'male',
      30,
      lbToKg(70 / 0.45359237),
      feetInchesToCm(5, 9)
    );
    expect(imperial.bmr).toBe(metric.bmr);
  });

  it('validates age, weight, and height limits', () => {
    expect(() => calculateBmr('male', 14, 70, 175)).toThrow();
    expect(() => calculateBmr('male', 101, 70, 175)).toThrow();
    expect(() => calculateBmr('female', 25, 1, 165)).toThrow();
    expect(() => calculateBmr('female', 25, 60, 40)).toThrow();
  });
});
