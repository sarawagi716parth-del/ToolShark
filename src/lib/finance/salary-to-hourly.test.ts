import { describe, expect, it } from 'vitest';
import { calculateSalaryBreakdown } from './salary-to-hourly';

describe('salary-to-hourly', () => {
  it('converts 52000 yearly with default schedule to all 5 periods', () => {
    const result = calculateSalaryBreakdown(52000, 'yearly');
    expect(result).toEqual({
      hourly: 25,
      daily: 200,
      weekly: 1000,
      monthly: 4333.33,
      yearly: 52000,
    });
  });

  it('converts from hourly, daily, weekly, and monthly inputs', () => {
    expect(calculateSalaryBreakdown(25, 'hourly').yearly).toBe(52000);
    expect(calculateSalaryBreakdown(200, 'daily').yearly).toBe(52000);
    expect(calculateSalaryBreakdown(1000, 'weekly').yearly).toBe(52000);
    expect(calculateSalaryBreakdown(5000, 'monthly').yearly).toBe(60000);
  });

  it('handles zero and rejects negative or invalid schedule values', () => {
    expect(calculateSalaryBreakdown(0, 'yearly')).toEqual({
      hourly: 0,
      daily: 0,
      weekly: 0,
      monthly: 0,
      yearly: 0,
    });
    expect(() => calculateSalaryBreakdown(-1, 'yearly')).toThrow();
    expect(() => calculateSalaryBreakdown(50000, 'yearly', 0)).toThrow();
    expect(() => calculateSalaryBreakdown(50000, 'yearly', 40, 0)).toThrow();
    expect(() => calculateSalaryBreakdown(50000, 'yearly', 40, 5, 0)).toThrow();
    expect(() => calculateSalaryBreakdown(50000, 'yearly', 40, 8, 52)).toThrow();
  });
});
