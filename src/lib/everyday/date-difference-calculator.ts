import {
  type CalendarDate,
  dayOfWeek,
  daysBetween,
} from '../shared/dates';
import { assertFinite } from '../shared/number';
import { calculateAge, formatAgeSpan } from './age-calculator';

export interface DateDifferenceResult {
  totalDays: number;
  years: number;
  months: number;
  days: number;
  spanFormatted: string;
  weeks: number;
  remainderDays: number;
  workingDays: number | null;
  swapped: boolean;
}

function countWeekdays(start: CalendarDate, totalDays: number): number {
  if (totalDays <= 0) {
    return 0;
  }
  const fullWeeks = Math.floor(totalDays / 7);
  const extraDays = totalDays % 7;
  const startDow = dayOfWeek(start);
  let working = fullWeeks * 5;
  for (let i = 0; i < extraDays; i++) {
    const dow = (startDow + i) % 7;
    if (dow >= 1 && dow <= 5) {
      working += 1;
    }
  }
  return working;
}

export function calculateDateDifference(
  startDate: CalendarDate,
  endDate: CalendarDate,
  includeEndDate = false,
  countWorkingDaysOnly = false
): DateDifferenceResult {
  const rawDiff = daysBetween(startDate, endDate);
  const swapped = rawDiff < 0;
  const start = swapped ? endDate : startDate;
  const end = swapped ? startDate : endDate;

  const spanDays = assertFinite(daysBetween(start, end), 'Day difference');
  const totalDays = assertFinite(
    spanDays + (includeEndDate ? 1 : 0),
    'Total days'
  );

  const ageSpan = calculateAge(start, end);
  const weeks = assertFinite(Math.floor(totalDays / 7), 'Weeks');
  const remainderDays = assertFinite(totalDays % 7, 'Remaining days');
  const workingDays = countWorkingDaysOnly
    ? assertFinite(countWeekdays(start, totalDays), 'Working days')
    : null;

  return {
    totalDays,
    years: ageSpan.years,
    months: ageSpan.months,
    days: ageSpan.days,
    spanFormatted: formatAgeSpan(ageSpan.years, ageSpan.months, ageSpan.days),
    weeks,
    remainderDays,
    workingDays,
    swapped,
  };
}
