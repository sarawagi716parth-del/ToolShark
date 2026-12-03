import { describe, expect, it } from 'vitest';
import { normalCdf, studentTCdf, studentTInv } from './distributions';

describe('distributions', () => {
  it('computes normalCdf accurately across key z values', () => {
    expect(normalCdf(0)).toBe(0.5);
    expect(Math.abs(normalCdf(1) - 0.841344746)).toBeLessThan(1e-7);
    expect(Math.abs(normalCdf(-1) - 0.158655254)).toBeLessThan(1e-7);
    expect(Math.abs(normalCdf(1.95996398) - 0.975)).toBeLessThan(1e-7);
    expect(Math.abs(normalCdf(1.64485363) - 0.95)).toBeLessThan(1e-7);
    expect(Math.abs(normalCdf(3) - 0.998650102)).toBeLessThan(1e-7);
    expect(Math.abs(normalCdf(-5) - 2.8665157e-7)).toBeLessThan(1e-9);
    expect(normalCdf(10)).toBeGreaterThan(0.999999999999);
    expect(() => normalCdf(Number.NaN)).toThrow();
  });

  it('computes studentTCdf accurately against known t-tables', () => {
    expect(studentTCdf(0, 10)).toBe(0.5);
    expect(Math.abs(studentTCdf(2.228139, 10) - 0.975)).toBeLessThan(1e-6);
    expect(Math.abs(studentTCdf(-0.5, 5) - 0.3191494)).toBeLessThan(1e-6);
    expect(Math.abs(studentTCdf(12.706205, 1) - 0.975)).toBeLessThan(1e-6);
    expect(() => studentTCdf(1, 0)).toThrow();
    expect(() => studentTCdf(1, -5)).toThrow();
  });

  it('computes studentTInv accurately to within 1e-6', () => {
    expect(studentTInv(0.5, 10)).toBe(0);
    expect(Math.abs(studentTInv(0.975, 24) - 2.06389856)).toBeLessThan(1e-6);
    expect(Math.abs(studentTInv(0.025, 24) + 2.06389856)).toBeLessThan(1e-6);
    expect(Math.abs(studentTInv(0.975, 10) - 2.22813885)).toBeLessThan(1e-6);
    expect(Math.abs(studentTInv(0.975, 1) - 12.7062047)).toBeLessThan(1e-6);
    expect(() => studentTInv(0, 10)).toThrow();
    expect(() => studentTInv(1, 10)).toThrow();
    expect(() => studentTInv(0.95, 0)).toThrow();
  });
});
