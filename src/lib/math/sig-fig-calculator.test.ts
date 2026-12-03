import { describe, expect, it } from 'vitest';
import { countSignificantFigures, roundToSigFigs } from './sig-fig-calculator';

describe('sig-fig-calculator', () => {
  it('counts significant figures from string representations', () => {
    expect(countSignificantFigures('0.00450')).toBe(3);
    expect(countSignificantFigures('1200')).toBe(2);
    expect(countSignificantFigures('1200.')).toBe(4);
    expect(countSignificantFigures('1.200e3')).toBe(4);
    expect(countSignificantFigures('105')).toBe(3);
    expect(countSignificantFigures('0')).toBe(1);
    expect(countSignificantFigures('-0.05020')).toBe(4);
  });

  it('returns null for invalid sig-fig inputs', () => {
    expect(countSignificantFigures('')).toBeNull();
    expect(countSignificantFigures('abc')).toBeNull();
    expect(countSignificantFigures('-')).toBeNull();
    expect(countSignificantFigures('12.3.4')).toBeNull();
  });

  it('rounds numbers to N significant figures and returns a string', () => {
    expect(roundToSigFigs(123456, 3)).toBe('123000');
    expect(roundToSigFigs(0.0012345, 2)).toBe('0.0012');
    expect(roundToSigFigs(2.5, 1)).toBe('3');
    expect(roundToSigFigs('9.99', 2)).toBe('10');
    expect(roundToSigFigs(-0.00456, 2)).toBe('-0.0046');
    expect(roundToSigFigs(0, 1)).toBe('0');
    expect(roundToSigFigs(0, 3)).toBe('0.00');
  });

  it('rejects invalid sig fig counts or non-numeric input when rounding', () => {
    expect(() => roundToSigFigs(123, 0)).toThrow();
    expect(() => roundToSigFigs(123, 22)).toThrow();
    expect(() => roundToSigFigs('abc', 2)).toThrow();
  });
});
