import { describe, expect, it } from 'vitest';
import { calculateEmi, resolveTenureMonths } from './emi-calculator';

describe('emi-calculator', () => {
  it('computes standard EMI, total interest, and amortization schedule', () => {
    const result = calculateEmi(1_000_000, 10, 240);
    expect(result.emi).toBe(9650.22);
    expect(result.totalInterest).toBe(1316051.95);
    expect(result.totalPayment).toBe(2316051.95);
    expect(result.schedule).toHaveLength(20);

    const totalPrincipalPaid = result.schedule.reduce(
      (sum, row) => sum + row.principalPaid,
      0
    );
    expect(Math.abs(totalPrincipalPaid - 1_000_000)).toBeLessThanOrEqual(0.01);
    expect(result.schedule[result.schedule.length - 1]?.closingBalance).toBe(0);
  });

  it('handles 0% interest rate correctly', () => {
    const result = calculateEmi(120000, 0, 12);
    expect(result.emi).toBe(10000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayment).toBe(120000);
    expect(result.schedule).toHaveLength(1);
    expect(result.schedule[0]).toEqual({
      year: 1,
      principalPaid: 120000,
      interestPaid: 0,
      closingBalance: 0,
    });
  });

  it('resolves years and months tenure and validates boundaries', () => {
    expect(resolveTenureMonths(20, 'years')).toBe(240);
    expect(resolveTenureMonths(1.5, 'years')).toBe(18);
    expect(resolveTenureMonths(600, 'months')).toBe(600);
    expect(resolveTenureMonths(0, 'months')).toBeNull();
    expect(resolveTenureMonths(601, 'months')).toBeNull();
    expect(resolveTenureMonths(12.5, 'months')).toBeNull();

    expect(() => calculateEmi(0, 10, 12)).toThrow();
    expect(() => calculateEmi(-5000, 10, 12)).toThrow();
    expect(() => calculateEmi(10000, -1, 12)).toThrow();
    expect(() => calculateEmi(10000, 51, 12)).toThrow();
    expect(() => calculateEmi(10000, 10, 0)).toThrow();
    expect(() => calculateEmi(10000, 10, 601)).toThrow();
  });
});
