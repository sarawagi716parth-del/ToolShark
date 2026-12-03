export interface CalendarDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..daysInMonth
}

const MS_PER_DAY = 86_400_000;

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function isLeapYear(year: number): boolean {
  if (!Number.isInteger(year)) {
    return false;
  }
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error('Month must be an integer between 1 and 12.');
  }
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function parseIsoDate(s: string): CalendarDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || month < 1 || month > 12) {
    return null;
  }
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    return null;
  }
  return { year, month, day };
}

export function toIsoDate(d: CalendarDate): string {
  const y = String(d.year).padStart(4, '0');
  const m = String(d.month).padStart(2, '0');
  const day = String(d.day).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toUtcDate(d: CalendarDate): Date {
  const dt = new Date(0);
  dt.setUTCFullYear(d.year, d.month - 1, d.day);
  dt.setUTCHours(0, 0, 0, 0);
  return dt;
}

export function addDays(d: CalendarDate, n: number): CalendarDate {
  if (!Number.isFinite(n)) {
    throw new Error('Day offset must be a finite number.');
  }
  const dt = toUtcDate(d);
  dt.setUTCDate(dt.getUTCDate() + Math.trunc(n));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

export function daysBetween(a: CalendarDate, b: CalendarDate): number {
  const diffMs = toUtcDate(b).getTime() - toUtcDate(a).getTime();
  return Math.round(diffMs / MS_PER_DAY);
}

export function dayOfWeek(d: CalendarDate): number {
  return toUtcDate(d).getUTCDay();
}

export function formatCalendarDateLong(d: CalendarDate): string {
  const weekday = WEEKDAY_NAMES[dayOfWeek(d)];
  const month = MONTH_NAMES[d.month - 1];
  return `${weekday}, ${d.day} ${month} ${d.year}`;
}
