import { describe, expect, it } from 'vitest';
import { calculateRoi } from './roi-calculator';

describe('roi-calculator', () => {
  it('calculates positive ROI and annualized ROI', () => {
    const result = calculateRoi(1000, 1500, 3, 'years');
    expect(result.roiPct).toBe(50);
    expect(result.gainOrLoss).toBe(500);
    expect(result.annualizedRoiPct).toBe(14.47);
  });

  it('handles loss cases and months period', () => {
    const loss = calculateRoi(1000, 800, 1, 'years');
    expect(loss.roiPct).toBe(-20);
    expect(loss.gainOrLoss).toBe(-200);
    expect(loss.annualizedRoiPct).toBe(-20);

    const totalLoss = calculateRoi(1000, 0, 24, 'months');
    expect(totalLoss.roiPct).toBe(-100);
    expect(totalLoss.annualizedRoiPct).toBe(-100);

    const months = calculateRoi(1000, 1500, 36, 'months');
    expect(months.annualizedRoiPct).toBe(14.47);
  });

  it('rejects non-positive invested or period, negative returned, and overflow', () => {
    expect(() => calculateRoi(0, 100, 1, 'years')).toThrow();
    expect(() => calculateRoi(-100, 100, 1, 'years')).toThrow();
    expect(() => calculateRoi(1000, -10, 1, 'years')).toThrow();
    expect(() => calculateRoi(1000, 1500, 0, 'years')).toThrow();
    expect(() => calculateRoi(1, 1000000, 0.1, 'months')).toThrow(
      /too large to calculate/i
    );
  });
});
