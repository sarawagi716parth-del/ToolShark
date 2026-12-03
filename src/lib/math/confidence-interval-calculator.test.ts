import { describe, expect, it } from 'vitest';
import { calculateConfidenceInterval } from './confidence-interval-calculator';

describe('confidence-interval-calculator', () => {
  it('computes t-based confidence interval, margin of error, and t*', () => {
    const result = calculateConfidenceInterval(100, 15, 25, 95);
    expect(result.tStar).toBe(2.0639);
    expect(result.marginOfError).toBe(6.19);
    expect(result.lower).toBe(93.81);
    expect(result.upper).toBe(106.19);
    expect(result.degreesOfFreedom).toBe(24);
  });

  it('supports 90% and 99% confidence levels and zero standard deviation', () => {
    const ci90 = calculateConfidenceInterval(50, 10, 16, 90);
    const ci99 = calculateConfidenceInterval(50, 10, 16, 99);
    expect(ci99.marginOfError).toBeGreaterThan(ci90.marginOfError);

    const zeroSd = calculateConfidenceInterval(10, 0, 10, 95);
    expect(zeroSd.lower).toBe(10);
    expect(zeroSd.upper).toBe(10);
    expect(zeroSd.marginOfError).toBe(0);
  });

  it('rejects sample size < 2 or negative standard deviation', () => {
    expect(() => calculateConfidenceInterval(100, 15, 1, 95)).toThrow();
    expect(() => calculateConfidenceInterval(100, 15, 2.5, 95)).toThrow();
    expect(() => calculateConfidenceInterval(100, -1, 25, 95)).toThrow();
  });
});
