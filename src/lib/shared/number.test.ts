import { describe, expect, it } from 'vitest';
import {
  assertFinite,
  formatCurrency,
  formatNumber,
  parseNumber,
  roundTo,
} from './number';

describe('assertFinite', () => {
  it('returns finite values and throws a clear error for Infinity or NaN', () => {
    expect(assertFinite(42, 'Result')).toBe(42);
    expect(assertFinite(0, 'Result')).toBe(0);
    expect(() => assertFinite(Number.POSITIVE_INFINITY, 'Annualized ROI')).toThrow(
      'Annualized ROI is too large to calculate. Try smaller values.'
    );
    expect(() => assertFinite(Number.NEGATIVE_INFINITY, 'Sum')).toThrow(
      'Sum is too large to calculate. Try smaller values.'
    );
    expect(() => assertFinite(Number.NaN, 'Mean')).toThrow(
      'Mean is too large to calculate. Try smaller values.'
    );
  });
});

describe('parseNumber', () => {
  it('parses plain, negative, decimal, and whitespace-padded numbers', () => {
    expect(parseNumber('42')).toBe(42);
    expect(parseNumber('  -3.14  ')).toBe(-3.14);
    expect(parseNumber('+0.5')).toBe(0.5);
    expect(parseNumber('.75')).toBe(0.75);
    expect(parseNumber('5.')).toBe(5);
    expect(parseNumber('-0')).toBe(0);
    expect(Object.is(parseNumber('-0'), 0)).toBe(true);
  });

  it('parses valid Western and Indian thousands separators', () => {
    expect(parseNumber('1,000')).toBe(1000);
    expect(parseNumber('1,000,000')).toBe(1000000);
    expect(parseNumber('10,00,000')).toBe(1000000);
    expect(parseNumber('12,34,56,789')).toBe(123456789);
    expect(parseNumber('1,234,567.89')).toBe(1234567.89);
    expect(parseNumber('-1,000')).toBe(-1000);
    expect(parseNumber('-12,34,567.89')).toBe(-1234567.89);
  });

  it('rejects badly placed commas', () => {
    expect(parseNumber('1,2,3')).toBeNull();
    expect(parseNumber('1,00')).toBeNull();
    expect(parseNumber('1,0000')).toBeNull();
    expect(parseNumber('1000,')).toBeNull();
    expect(parseNumber(',1000')).toBeNull();
    expect(parseNumber('1,000.5,0')).toBeNull();
    expect(parseNumber('1.000,5')).toBeNull();
    expect(parseNumber('1234,567')).toBeNull();
    expect(parseNumber('100,00,000')).toBeNull();
  });

  it('parses scientific notation', () => {
    expect(parseNumber('1.2e3')).toBe(1200);
    expect(parseNumber('-2.5E-2')).toBe(-0.025);
  });

  it('returns null for invalid, empty, or non-finite inputs', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('   ')).toBeNull();
    expect(parseNumber('-')).toBeNull();
    expect(parseNumber('.')).toBeNull();
    expect(parseNumber('-.')).toBeNull();
    expect(parseNumber(',')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('12abc')).toBeNull();
    expect(parseNumber('1.2.3')).toBeNull();
    expect(parseNumber('Infinity')).toBeNull();
    expect(parseNumber('NaN')).toBeNull();
    expect(parseNumber('1e999')).toBeNull();
  });
});

describe('roundTo', () => {
  it('rounds half away from zero without float noise', () => {
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(-1.005, 2)).toBe(-1.01);
    expect(roundTo(2.675, 2)).toBe(2.68);
    expect(roundTo(2.5, 0)).toBe(3);
    expect(roundTo(-2.5, 0)).toBe(-3);
  });

  it('handles zero, very small, very large, and preserves non-finite inputs', () => {
    expect(roundTo(0, 2)).toBe(0);
    expect(Object.is(roundTo(-0.0001, 2), 0)).toBe(true);
    expect(roundTo(1.2345e-5, 7)).toBe(0.0000123);
    expect(roundTo(1e20, 2)).toBe(1e20);
    expect(Number.isNaN(roundTo(Number.NaN, 2))).toBe(true);
    expect(roundTo(Number.POSITIVE_INFINITY, 2)).toBe(Number.POSITIVE_INFINITY);
    expect(roundTo(Number.NEGATIVE_INFINITY, 2)).toBe(Number.NEGATIVE_INFINITY);
  });
});

describe('formatNumber & formatCurrency', () => {
  it('formats numbers and returns "—" for non-finite inputs', () => {
    expect(formatNumber(1234.5, 2, 'en-US')).toBe('1,234.50');
    expect(formatNumber(1.005, 2, 'en-US')).toBe('1.01');
    expect(formatNumber(42, 0, 'en-US')).toBe('42');
    expect(formatNumber(Number.NaN, 2, 'en-US')).toBe('—');
    expect(formatNumber(Number.POSITIVE_INFINITY, 2, 'en-US')).toBe('—');
    expect(formatNumber(Number.NEGATIVE_INFINITY, 2, 'en-US')).toBe('—');
  });

  it('formats supported currencies and returns "—" for non-finite inputs', () => {
    expect(formatCurrency(1000, 'USD', 'en-US')).toBe('$1,000.00');
    expect(formatCurrency(100000, 'INR', 'en-IN')).toContain('1,00,000.00');
    expect(formatCurrency(Number.NaN, 'USD', 'en-US')).toBe('—');
    expect(formatCurrency(Number.POSITIVE_INFINITY, 'USD', 'en-US')).toBe('—');
  });
});
