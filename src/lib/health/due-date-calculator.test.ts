import { describe, expect, it } from 'vitest';
import { parseIsoDate } from '../shared/dates';
import { calculateDueDate } from './due-date-calculator';

describe('due-date-calculator', () => {
  it('calculates due date with standard 28-day and 30-day cycles', () => {
    const lmp = parseIsoDate('2026-01-01')!;
    const today = parseIsoDate('2026-06-01')!;

    const res28 = calculateDueDate(lmp, 28, today);
    expect(res28.dueDateIso).toBe('2026-10-08');
    expect(res28.dueDateFormatted).toBe('Thursday, 8 October 2026');
    expect(res28.weeksPregnant).toBe(21);
    expect(res28.daysRemainder).toBe(4);
    expect(res28.trimester).toBe(2);
    expect(res28.daysRemaining).toBe(129);

    const res30 = calculateDueDate(lmp, 30, today);
    expect(res30.dueDateIso).toBe('2026-10-10');
  });

  it('assigns trimesters and rejects future or >44 week dates', () => {
    const today = parseIsoDate('2026-06-01')!;
    expect(calculateDueDate(parseIsoDate('2026-05-01')!, 28, today).trimester).toBe(1);
    expect(calculateDueDate(parseIsoDate('2025-11-01')!, 28, today).trimester).toBe(3);

    expect(() =>
      calculateDueDate(parseIsoDate('2026-06-02')!, 28, today)
    ).toThrow(/future/i);
    expect(() =>
      calculateDueDate(parseIsoDate('2025-07-01')!, 28, today)
    ).toThrow(/44 weeks/i);
    expect(() =>
      calculateDueDate(parseIsoDate('2026-01-01')!, 20, today)
    ).toThrow();
    expect(() =>
      calculateDueDate(parseIsoDate('2026-01-01')!, 46, today)
    ).toThrow();
  });
});
