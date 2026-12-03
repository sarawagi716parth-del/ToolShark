import { describe, expect, it } from 'vitest';
import { CM_PER_IN } from '../shared/units';
import { calculateBodyFat, getBodyFatCategory } from './body-fat-calculator';

describe('body-fat-calculator', () => {
  it('computes US Navy body fat % for male and female', () => {
    const male = calculateBodyFat({
      sex: 'male',
      heightCm: 178,
      neckCm: 38,
      waistCm: 85,
      weightKg: 75,
    });
    expect(male.bodyFatPct).toBe(16.4);
    expect(male.category).toBe('Fitness');
    expect(male.fatMassKg).toBe(12.3);
    expect(male.leanMassKg).toBe(62.7);

    const female = calculateBodyFat({
      sex: 'female',
      heightCm: 165,
      neckCm: 32,
      waistCm: 70,
      hipCm: 95,
    });
    expect(female.bodyFatPct).toBe(24.9);
    expect(female.category).toBe('Fitness');
    expect(female.fatMassKg).toBeNull();
  });

  it('uses below-X category boundaries cleanly', () => {
    expect(getBodyFatCategory(13.5, 'male')).toBe('Athletes');
    expect(getBodyFatCategory(24.9, 'female')).toBe('Fitness');
  });

  it('matches across metric and imperial inputs', () => {
    const metric = calculateBodyFat({
      sex: 'male',
      heightCm: 178,
      neckCm: 38,
      waistCm: 85,
    });
    const imperial = calculateBodyFat({
      sex: 'male',
      heightCm: (178 / CM_PER_IN) * CM_PER_IN,
      neckCm: (38 / CM_PER_IN) * CM_PER_IN,
      waistCm: (85 / CM_PER_IN) * CM_PER_IN,
    });
    expect(imperial.bodyFatPct).toBe(metric.bodyFatPct);
  });

  it('rejects impossible circumferences and out-of-range results', () => {
    expect(() =>
      calculateBodyFat({ sex: 'male', heightCm: 178, neckCm: 40, waistCm: 38 })
    ).toThrow(/greater than neck/i);

    expect(() =>
      calculateBodyFat({
        sex: 'female',
        heightCm: 165,
        neckCm: 100,
        waistCm: 40,
        hipCm: 50,
      })
    ).toThrow(/greater than neck/i);

    expect(() =>
      calculateBodyFat({ sex: 'male', heightCm: 178, neckCm: 50, waistCm: 51 })
    ).toThrow(/don't look right/i);
  });
});
