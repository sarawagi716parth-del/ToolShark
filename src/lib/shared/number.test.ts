import { describe, expect, it } from 'vitest';
import { formatCurrency, formatNumber, parseNumber, roundTo } from './number';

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

  it('parses Western and Indian thousands separators', () => {
    expect(parseNumber('1,000,000')).toBe(1000000);
    expect(parseNumber('10,00,000')).toBe(1000000);
    expect(parseNumber('-12,34,567.89')).toBe(-1234567.89);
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
    expect(parseNumber(',100')).toBeNull();
    expect(parseNumber('100,')).toBeNull();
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

  it('handles zero, very small, very large, and non-finite numbers', () => {
    expect(roundTo(0, 2)).toBe(0);
    expect(Object.is(roundTo(-0.0001, 2), 0)).toBe(true);
    expect(roundTo(1.2345e-5, 7)).toBe(0.0000123);
    expect(roundTo(1e20, 2)).toBe(1e20);
    expect(roundTo(Number.NaN, 2)).toBe(0);
    expect(roundTo(Number.POSITIVE_INFINITY, 2)).toBe(0);
  });
});

describe('formatNumber & formatCurrency', () => {
  it('formats numbers with requested decimal places', () => {
    expect(formatNumber(1234.5, 2, 'en-US')).toBe('1,234.50');
    expect(formatNumber(1.005, 2, 'en-US')).toBe('1.01');
    expect(formatNumber(42, 0, 'en-US')).toBe('42');
    expect(formatNumber(Number.NaN, 2, 'en-US')).toBe('0');
  });

  it('formats supported currencies cleanly', () => {
    expect(formatCurrency(1000, 'USD', 'en-US')).toBe('$1,000.00');
    expect(formatCurrency(100000, 'INR', 'en-IN')).toContain('1,00,000.00');
    expect(formatCurrency(Number.NaN, 'USD', 'en-US')).toBe('$0.00');
  });
});
