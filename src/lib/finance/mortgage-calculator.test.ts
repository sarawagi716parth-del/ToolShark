import { describe, expect, it } from 'vitest';
import { calculateMortgage } from './mortgage-calculator';

describe('mortgage-calculator', () => {
  it('calculates mortgage payment, loan amount, and total cost', () => {
    const result = calculateMortgage(300000, 20, 'percent', 6.5, 30);
    expect(result.loanAmount).toBe(240000);
    expect(result.downPaymentAmount).toBe(60000);
    expect(result.monthlyPayment).toBe(1516.96);
    expect(result.schedule).toHaveLength(30);
    expect(result.schedule[29]?.closingBalance).toBe(0);
    expect(result.totalCost).toBe(roundSum(60000 + 240000 + result.totalInterest));
  });

  it('supports amount mode and 0 down payment', () => {
    const result = calculateMortgage(250000, 50000, 'amount', 6, 15);
    expect(result.loanAmount).toBe(200000);
    expect(result.downPaymentAmount).toBe(50000);
    expect(result.monthlyPayment).toBe(1687.71);

    const zeroDown = calculateMortgage(120000, 0, 'amount', 0, 1);
    expect(zeroDown.loanAmount).toBe(120000);
    expect(zeroDown.monthlyPayment).toBe(10000);
  });

  it('rejects invalid inputs and down payment >= price', () => {
    expect(() => calculateMortgage(0, 10, 'percent', 6, 30)).toThrow();
    expect(() => calculateMortgage(300000, -5, 'amount', 6, 30)).toThrow();
    expect(() => calculateMortgage(300000, 300000, 'amount', 6, 30)).toThrow();
    expect(() => calculateMortgage(300000, 100, 'percent', 6, 30)).toThrow();
    expect(() => calculateMortgage(300000, 20, 'percent', 6, 0)).toThrow();
    expect(() => calculateMortgage(300000, 20, 'percent', 6, 51)).toThrow();
  });
});

function roundSum(n: number): number {
  return Math.round(n * 100) / 100;
}
