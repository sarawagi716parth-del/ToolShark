import { describe, expect, it } from 'vitest';
import { parseIsoDate } from '../shared/dates';
import { calculateDateDifference } from './date-difference-calculator';

describe('date-difference-calculator', () => {
  it('computes total days, span, and weeks between dates', () => {
    const start = parseIsoDate('2026-01-01')!;
    const end = parseIsoDate('2026-12-31')!;

    const exclusive = calculateDateDifference(start, end, false, false);
    expect(exclusive.totalDays).toBe(364);
    expect(exclusive.months).toBe(11);
    expect(exclusive.days).toBe(30);
    expect(exclusive.weeks).toBe(52);
    expect(exclusive.remainderDays).toBe(0);
    expect(exclusive.swapped).toBe(false);

    const inclusive = calculateDateDifference(start, end, true, false);
    expect(inclusive.totalDays).toBe(365);
    expect(inclusive.months).toBe(11);
    expect(inclusive.days).toBe(30);
  });

  it('counts Mon-Fri working days accurately', () => {
    const dec = calculateDateDifference(
      parseIsoDate('2026-12-01')!,
      parseIsoDate('2026-12-31')!,
      true,
      true
    );
    expect(dec.workingDays).toBe(23);

    const jan = calculateDateDifference(
      parseIsoDate('2026-01-01')!,
      parseIsoDate('2026-01-31')!,
      true,
      true
    );
    expect(jan.workingDays).toBe(22);
  });

  it('swaps reversed dates and flags swapped=true', () => {
    const res = calculateDateDifference(
      parseIsoDate('2026-12-31')!,
      parseIsoDate('2026-01-01')!,
      false,
      false
    );
    expect(res.swapped).toBe(true);
    expect(res.totalDays).toBe(364);
  });
});
