import { describe, expect, it } from 'vitest';
import {
  CM_PER_IN,
  cmToFeetInches,
  feetInchesToCm,
  KG_PER_LB,
  kgToLb,
  lbToKg,
  LITRES_PER_US_GALLON,
  SQM_PER_SQFT,
} from './units';

describe('shared units', () => {
  it('exports exact conversion constants', () => {
    expect(KG_PER_LB).toBe(0.45359237);
    expect(CM_PER_IN).toBe(2.54);
    expect(SQM_PER_SQFT).toBe(0.09290304);
    expect(LITRES_PER_US_GALLON).toBe(3.785411784);
  });

  it('converts between feet/inches and cm accurately', () => {
    expect(feetInchesToCm(5, 9)).toBeCloseTo(175.26, 6);
    expect(feetInchesToCm(0, 0)).toBe(0);
    expect(cmToFeetInches(175)).toEqual({ feet: 5, inches: 8.9 });
    // Carries 12.0 inches over to next foot
    expect(cmToFeetInches(182.87)).toEqual({ feet: 6, inches: 0 });
  });

  it('converts between lb and kg accurately', () => {
    expect(lbToKg(154)).toBeCloseTo(69.85322498, 6);
    expect(kgToLb(lbToKg(154))).toBeCloseTo(154, 6);
    expect(kgToLb(0)).toBe(0);
  });

  it('throws on non-finite or overflowing inputs', () => {
    expect(() => feetInchesToCm(Number.NaN, 0)).toThrow();
    expect(() => feetInchesToCm(1e308, 0)).toThrow(/too large/i);
    expect(() => lbToKg(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => kgToLb(1e308)).toThrow(/too large/i);
    expect(() => cmToFeetInches(Number.NaN)).toThrow();
  });
});
