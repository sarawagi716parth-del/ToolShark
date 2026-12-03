import { describe, expect, it } from 'vitest';
import { parseIsoDate } from '../shared/dates';
import { calculateAge } from './age-calculator';

describe('age-calculator', () => {
  it('computes exact age, totals, and next birthday', () => {
    const birth = parseIsoDate('1995-08-15')!;
    const target = parseIsoDate('2026-12-04')!;
    const res = calculateAge(birth, target);

    expect(res.years).toBe(31);
    expect(res.months).toBe(3);
    expect(res.days).toBe(19);
    expect(res.formatted).toBe('31 years, 3 months, 19 days');
    expect(res.totalDays).toBe(11434);
    expect(res.totalMonths).toBe(375);
    expect(res.totalWeeks).toBe(1633);
    expect(res.nextBirthdayIso).toBe('2027-08-15');
  });

  it('handles Feb 29 leap-year births and month-end dates accurately', () => {
    const leapBirth = parseIsoDate('2000-02-29')!;
    const feb28 = calculateAge(leapBirth, parseIsoDate('2025-02-28')!);
    expect(feb28.formatted).toBe('25 years, 0 months, 0 days');

    const mar01 = calculateAge(leapBirth, parseIsoDate('2025-03-01')!);
    expect(mar01.formatted).toBe('25 years, 0 months, 1 day');

    const jan31 = calculateAge(
      parseIsoDate('2026-01-31')!,
      parseIsoDate('2026-02-28')!
    );
    expect(jan31.formatted).toBe('0 years, 1 month, 0 days');
  });

  it('handles same day and rejects birth date after target date', () => {
    const d = parseIsoDate('2026-05-01')!;
    const same = calculateAge(d, d);
    expect(same.totalDays).toBe(0);
    expect(same.daysUntilNextBirthday).toBe(0);

    expect(() =>
      calculateAge(parseIsoDate('2026-05-02')!, d)
    ).toThrow(/after/i);
  });
});
