import { describe, expect, it } from 'vitest';
import { calculatePValue } from './p-value-calculator';

describe('p-value-calculator', () => {
  it('computes z-test and t-test p-values within 1e-4', () => {
    const zTwo = calculatePValue('z', 1.96, 'two-tailed');
    expect(Math.abs(zTwo.pValue - 0.05)).toBeLessThan(1e-4);
    expect(zTwo.significantAt05).toBe(true);

    const zRight = calculatePValue('z', 1.645, 'right');
    expect(Math.abs(zRight.pValue - 0.05)).toBeLessThan(1e-4);
    expect(zRight.significantAt05).toBe(true);

    const tTwo = calculatePValue('t', 2.228, 'two-tailed', 10);
    expect(Math.abs(tTwo.pValue - 0.05)).toBeLessThan(1e-4);

    const tNeg = calculatePValue('t', -0.5, 'two-tailed', 5);
    expect(Math.abs(tNeg.pValue - 0.6383)).toBeLessThan(1e-4);
    expect(tNeg.significantAt05).toBe(false);
  });

  it('handles left tail, zero score, and invalid degrees of freedom', () => {
    expect(calculatePValue('z', 0, 'two-tailed').pValue).toBe(1);
    expect(calculatePValue('z', 0, 'left').pValue).toBe(0.5);
    expect(() => calculatePValue('t', 1.5, 'two-tailed', 0)).toThrow();
    expect(() => calculatePValue('t', 1.5, 'two-tailed', -2)).toThrow();
    expect(() => calculatePValue('z', Number.NaN, 'left')).toThrow();
  });
});
