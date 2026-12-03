import { describe, expect, it } from 'vitest';
import { feetInchesToCm, lbToKg } from '../shared/units';
import { calculateBmi, getBmiCategory } from './bmi-calculator';

describe('bmi-calculator', () => {
  it('computes BMI and category in metric', () => {
    const res = calculateBmi(70, 175, false);
    expect(res.bmi).toBe(22.9);
    expect(res.category).toBe('Normal');
    expect(res.healthyMinKg).toBe(56.7);
    expect(res.healthyMaxKg).toBe(76.3);
  });

  it('computes matching BMI from imperial conversions', () => {
    const kg = lbToKg(154);
    const cm = feetInchesToCm(5, 9);
    const res = calculateBmi(kg, cm, false);
    expect(res.bmi).toBe(22.7);
    expect(res.category).toBe('Normal');
  });

  it('applies WHO vs Asian cut-offs accurately', () => {
    expect(getBmiCategory(24, false)).toBe('Normal');
    expect(getBmiCategory(24, true)).toBe('Overweight');

    // Weight that gives BMI = 24 at 175 cm (24 * 1.75^2 = 73.5 kg)
    const who = calculateBmi(73.5, 175, false);
    const asian = calculateBmi(73.5, 175, true);
    expect(who.bmi).toBe(24);
    expect(who.category).toBe('Normal');
    expect(asian.category).toBe('Overweight');
    expect(asian.healthyMaxKg).toBeLessThan(who.healthyMaxKg);
  });

  it('validates height and weight ranges', () => {
    expect(() => calculateBmi(70, 49)).toThrow();
    expect(() => calculateBmi(70, 273)).toThrow();
    expect(() => calculateBmi(1.9, 175)).toThrow();
    expect(() => calculateBmi(651, 175)).toThrow();
    expect(() => calculateBmi(Number.NaN, 175)).toThrow();
  });
});
