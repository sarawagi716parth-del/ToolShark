import { describe, expect, it } from 'vitest';
import { calculatePaint } from './paint-calculator';

describe('paint-calculator', () => {
  it('calculates metric wall area, paint needed, and whole-litre buy amount', () => {
    const res = calculatePaint({
      unit: 'metric',
      length: 4,
      width: 5,
      height: 2.7,
      doors: 1,
      windows: 1,
      coats: 2,
      coverage: 10,
    });
    expect(res.wallArea).toBe(45.2);
    expect(res.paintNeeded).toBe(9.04);
    expect(res.buyAmount).toBe(10);
  });

  it('supports imperial units', () => {
    const res = calculatePaint({
      unit: 'imperial',
      length: 12,
      width: 14,
      height: 9,
      doors: 1,
      windows: 2,
      coats: 2,
      coverage: 350,
    });
    // 2*(12+14)*9 - 21 - 30 = 468 - 51 = 417 sq ft; * 2 / 350 = 2.3828 -> 2.38, buy 3
    expect(res.wallArea).toBe(417);
    expect(res.paintNeeded).toBe(2.38);
    expect(res.buyAmount).toBe(3);
  });

  it('rejects when openings exceed wall area or inputs are invalid', () => {
    expect(() =>
      calculatePaint({
        unit: 'metric',
        length: 2,
        width: 2,
        height: 2,
        doors: 10,
        windows: 0,
        coats: 1,
        coverage: 10,
      })
    ).toThrow(/all the wall area/i);

    expect(() =>
      calculatePaint({
        unit: 'metric',
        length: 0,
        width: 5,
        height: 2.7,
        doors: 0,
        windows: 0,
        coats: 2,
        coverage: 10,
      })
    ).toThrow();
  });
});
