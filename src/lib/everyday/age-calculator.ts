import {
  type CalendarDate,
  daysBetween,
  daysInMonth,
  formatCalendarDateLong,
  toIsoDate,
} from '../shared/dates';
import { assertFinite } from '../shared/number';

export interface AgeResult {
  years: number;
  months: number;
  days: number;
  formatted: string;
  totalMonths: number;
  totalWeeks: number;
  totalDays: number;
  nextBirthday: CalendarDate;
  nextBirthdayFormatted: string;
  nextBirthdayIso: string;
  daysUntilNextBirthday: number;
}

function clampDay(year: number, month: number, day: number): CalendarDate {
  return {
    year,
    month,
    day: Math.min(day, daysInMonth(year, month)),
  };
}

function addMonthsClamped(
  base: CalendarDate,
  totalMonthsToAdd: number
): CalendarDate {
  const zeroBasedMonth = base.month - 1 + totalMonthsToAdd;
  const year = base.year + Math.floor(zeroBasedMonth / 12);
  const month = (zeroBasedMonth % 12) + 1;
  return clampDay(year, month, base.day);
}

export function formatAgeSpan(
  years: number,
  months: number,
  days: number
): string {
  const yLabel = years === 1 ? 'year' : 'years';
  const mLabel = months === 1 ? 'month' : 'months';
  const dLabel = days === 1 ? 'day' : 'days';
  return `${years} ${yLabel}, ${months} ${mLabel}, ${days} ${dLabel}`;
}

export function calculateAge(
  birthDate: CalendarDate,
  asOfDate: CalendarDate
): AgeResult {
  const totalDays = assertFinite(daysBetween(birthDate, asOfDate), 'Total days');
  if (totalDays < 0) {
    throw new Error('Birth date cannot be after the target date.');
  }

  let years = asOfDate.year - birthDate.year;
  const yearAnchor = clampDay(
    birthDate.year + years,
    birthDate.month,
    birthDate.day
  );
  if (daysBetween(yearAnchor, asOfDate) < 0) {
    years -= 1;
  }

  let months = 0;
  let anchor = clampDay(
    birthDate.year + years,
    birthDate.month,
    birthDate.day
  );
  for (let m = 11; m >= 0; m--) {
    const candidate = addMonthsClamped(birthDate, years * 12 + m);
    if (daysBetween(candidate, asOfDate) >= 0) {
      months = m;
      anchor = candidate;
      break;
    }
  }

  const days = assertFinite(daysBetween(anchor, asOfDate), 'Days');
  const totalMonths = assertFinite(years * 12 + months, 'Total months');
  const totalWeeks = assertFinite(Math.floor(totalDays / 7), 'Total weeks');

  let nextBirthday = clampDay(asOfDate.year, birthDate.month, birthDate.day);
  if (daysBetween(asOfDate, nextBirthday) < 0) {
    nextBirthday = clampDay(asOfDate.year + 1, birthDate.month, birthDate.day);
  }
  const daysUntilNextBirthday = assertFinite(
    daysBetween(asOfDate, nextBirthday),
    'Days until next birthday'
  );

  return {
    years,
    months,
    days,
    formatted: formatAgeSpan(years, months, days),
    totalMonths,
    totalWeeks,
    totalDays,
    nextBirthday,
    nextBirthdayFormatted: formatCalendarDateLong(nextBirthday),
    nextBirthdayIso: toIsoDate(nextBirthday),
    daysUntilNextBirthday,
  };
}
