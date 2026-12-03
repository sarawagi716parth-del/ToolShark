import { describe, expect, it } from 'vitest';
import {
  calculateShapeArea,
  calculateSquareFootage,
} from './square-footage-calculator';

describe('square-footage-calculator', () => {
  it('calculates rectangle, circle, and triangle areas in sq ft and sq m', () => {
    expect(
      calculateShapeArea({
        shape: 'rectangle',
        unit: 'ft',
        primary: 12,
        secondary: 10,
      })
    ).toEqual({ sqFt: 120, sqM: 11.15 });

    expect(
      calculateShapeArea({
        shape: 'circle',
        unit: 'ft',
        primary: 5,
      }).sqFt
    ).toBe(78.54);

    expect(
      calculateShapeArea({
        shape: 'triangle',
        unit: 'ft',
        primary: 10,
        secondary: 6,
      }).sqFt
    ).toBe(30);
  });

  it('sums multiple shapes and supports metric inputs', () => {
    const res = calculateSquareFootage([
      { shape: 'rectangle', unit: 'ft', primary: 12, secondary: 10 },
      { shape: 'triangle', unit: 'ft', primary: 10, secondary: 6 },
    ]);
    expect(res.totalSqFt).toBe(150);
    expect(res.rows).toHaveLength(2);

    const metric = calculateShapeArea({
      shape: 'rectangle',
      unit: 'm',
      primary: 4,
      secondary: 5,
    });
    expect(metric.sqM).toBe(20);
    expect(metric.sqFt).toBe(215.28);
  });

  it('rejects non-positive dimensions, overflow, or invalid row count', () => {
    expect(() =>
      calculateShapeArea({ shape: 'rectangle', unit: 'ft', primary: 0, secondary: 10 })
    ).toThrow();
    expect(() =>
      calculateShapeArea({ shape: 'circle', unit: 'ft', primary: -5 })
    ).toThrow();
    expect(() =>
      calculateShapeArea({ shape: 'circle', unit: 'ft', primary: 1e200 })
    ).toThrow(/too large/i);
    expect(() => calculateSquareFootage([])).toThrow();
  });
});
