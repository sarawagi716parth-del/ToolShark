import { describe, expect, it } from 'vitest';
import {
  addDays,
  dayOfWeek,
  daysBetween,
  daysInMonth,
  formatCalendarDateLong,
  isLeapYear,
  parseIsoDate,
  toIsoDate,
} from './dates';

describe('shared calendar dates', () => {
  it('detects leap years accurately', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
  });

  it('computes daysInMonth and validates ISO dates', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
    expect(() => daysInMonth(2026, 13)).toThrow();

    expect(parseIsoDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(parseIsoDate('2000-02-29')).toEqual({ year: 2000, month: 2, day: 29 });
    expect(parseIsoDate('2025-02-29')).toBeNull();
    expect(parseIsoDate('1900-02-29')).toBeNull();
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
    expect(parseIsoDate('not-a-date')).toBeNull();
    expect(parseIsoDate('')).toBeNull();
  });

  it('adds days across month, leap-year, and year boundaries', () => {
    const endOfYear = parseIsoDate('2025-12-30')!;
    expect(toIsoDate(addDays(endOfYear, 3))).toBe('2026-01-02');
    expect(toIsoDate(addDays(parseIsoDate('2026-01-02')!, -3))).toBe('2025-12-30');
    expect(toIsoDate(addDays(parseIsoDate('2024-02-28')!, 1))).toBe('2024-02-29');
    expect(toIsoDate(addDays(parseIsoDate('2025-02-28')!, 1))).toBe('2025-03-01');
  });

  it('computes signed daysBetween, dayOfWeek, and long formatting', () => {
    const a = parseIsoDate('2026-01-01')!;
    const b = parseIsoDate('2026-10-08')!;
    expect(daysBetween(a, b)).toBe(280);
    expect(daysBetween(b, a)).toBe(-280);
    expect(daysBetween(a, a)).toBe(0);

    // 2026-10-08 is Thursday (4)
    expect(dayOfWeek(b)).toBe(4);
    expect(formatCalendarDateLong(b)).toBe('Thursday, 8 October 2026');
  });
});
