import { describe, expect, it } from 'vitest';
import {
  calculatePercentOf,
  calculatePercentageChange,
  calculateWhatPercentOf,
} from './percentage-calculator';

describe('percentage-calculator', () => {
  it('computes X% of Y', () => {
    expect(calculatePercentOf(15, 200)).toBe(30);
    expect(calculatePercentOf(0, 200)).toBe(0);
    expect(calculatePercentOf(-10, 200)).toBe(-20);
  });

  it('computes X is what % of Y and rejects zero denominator', () => {
    expect(calculateWhatPercentOf(30, 200)).toBe(15);
    expect(calculateWhatPercentOf(0, 200)).toBe(0);
    expect(() => calculateWhatPercentOf(10, 0)).toThrow();
  });

  it('computes % change and handles increase, decrease, and zero base', () => {
    expect(calculatePercentageChange(80, 100)).toEqual({
      changePct: 25,
      absoluteChange: 20,
      direction: 'increase',
    });
    expect(calculatePercentageChange(100, 80)).toEqual({
      changePct: -20,
      absoluteChange: -20,
      direction: 'decrease',
    });
    expect(calculatePercentageChange(50, 50)).toEqual({
      changePct: 0,
      absoluteChange: 0,
      direction: 'no-change',
    });
    expect(() => calculatePercentageChange(0, 50)).toThrow(
      /zero/i
    );
  });
});
