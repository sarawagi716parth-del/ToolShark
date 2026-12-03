import { describe, expect, it } from 'vitest';
import { calculateCompoundInterest } from './compound-interest-calculator';

describe('compound-interest-calculator', () => {
  it('matches monthly compounding without contributions', () => {
    const result = calculateCompoundInterest(10000, 8, 10, 'monthly', 0);
    expect(result.finalAmount).toBe(22196.4);
    expect(result.totalContributed).toBe(10000);
    expect(result.totalInterestEarned).toBe(12196.4);
    expect(result.schedule).toHaveLength(10);
  });

  it('matches monthly compounding with monthly contributions', () => {
    const result = calculateCompoundInterest(10000, 8, 10, 'monthly', 1000);
    expect(result.finalAmount).toBe(205142.44);
    expect(result.totalContributed).toBe(130000);
    expect(result.totalInterestEarned).toBe(75142.44);
  });

  it('matches yearly compounding without contributions', () => {
    const result = calculateCompoundInterest(10000, 8, 10, 'yearly', 0);
    expect(result.finalAmount).toBe(21589.25);
    expect(result.totalInterestEarned).toBe(11589.25);
  });

  it('handles zero principal, zero rate, daily compounding, and rejects invalid inputs', () => {
    const zeroRate = calculateCompoundInterest(5000, 0, 2, 'daily', 100);
    expect(zeroRate.finalAmount).toBe(7400);
    expect(zeroRate.totalInterestEarned).toBe(0);

    const zeroPrincipal = calculateCompoundInterest(0, 6, 1, 'quarterly', 100);
    expect(zeroPrincipal.totalContributed).toBe(1200);
    expect(zeroPrincipal.finalAmount).toBeGreaterThan(1200);

    expect(() => calculateCompoundInterest(-1, 8, 10, 'monthly', 0)).toThrow();
    expect(() => calculateCompoundInterest(1000, -1, 10, 'monthly', 0)).toThrow();
    expect(() => calculateCompoundInterest(1000, 8, 0, 'monthly', 0)).toThrow();
    expect(() => calculateCompoundInterest(1000, 8, 10, 'monthly', -10)).toThrow();
  });
});
