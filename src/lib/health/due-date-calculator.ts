import {
  addDays,
  type CalendarDate,
  daysBetween,
  formatCalendarDateLong,
  toIsoDate,
} from '../shared/dates';
import { assertFinite } from '../shared/number';

export interface DueDateResult {
  dueDate: CalendarDate;
  dueDateIso: string;
  dueDateFormatted: string;
  weeksPregnant: number;
  daysRemainder: number;
  trimester: 1 | 2 | 3;
  daysRemaining: number;
}

export function calculateDueDate(
  lastPeriod: CalendarDate,
  cycleLengthDays: number,
  today: CalendarDate
): DueDateResult {
  if (
    !Number.isFinite(cycleLengthDays) ||
    !Number.isInteger(cycleLengthDays) ||
    cycleLengthDays < 21 ||
    cycleLengthDays > 45
  ) {
    throw new Error('Average cycle length must be between 21 and 45 days.');
  }

  const daysSince = assertFinite(daysBetween(lastPeriod, today), 'Gestational days');
  if (daysSince < 0) {
    throw new Error('Last period date cannot be in the future.');
  }
  if (daysSince > 44 * 7) {
    throw new Error('Last period date cannot be more than 44 weeks ago.');
  }

  const dueDate = addDays(lastPeriod, 280 + (cycleLengthDays - 28));
  const weeksPregnant = assertFinite(Math.floor(daysSince / 7), 'Gestational weeks');
  const daysRemainder = assertFinite(daysSince % 7, 'Gestational days');
  const trimester: 1 | 2 | 3 =
    weeksPregnant <= 13 ? 1 : weeksPregnant <= 27 ? 2 : 3;
  const daysRemaining = assertFinite(
    daysBetween(today, dueDate),
    'Days remaining'
  );

  return {
    dueDate,
    dueDateIso: toIsoDate(dueDate),
    dueDateFormatted: formatCalendarDateLong(dueDate),
    weeksPregnant,
    daysRemainder,
    trimester,
    daysRemaining,
  };
}
