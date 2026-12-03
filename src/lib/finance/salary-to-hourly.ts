import { assertFinite, roundTo } from '../shared/number';

export type PayPeriod = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface SalaryBreakdown {
  hourly: number;
  daily: number;
  weekly: number;
  monthly: number;
  yearly: number;
}

export function calculateSalaryBreakdown(
  amount: number,
  period: PayPeriod,
  hoursPerWeek = 40,
  daysPerWeek = 5,
  weeksPerYear = 52
): SalaryBreakdown {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('Pay amount cannot be negative.');
  }
  if (!Number.isFinite(hoursPerWeek) || hoursPerWeek <= 0 || hoursPerWeek > 168) {
    throw new Error('Hours per week must be between 0 and 168.');
  }
  if (!Number.isFinite(daysPerWeek) || daysPerWeek <= 0 || daysPerWeek > 7) {
    throw new Error('Days per week must be between 0 and 7.');
  }
  if (!Number.isFinite(weeksPerYear) || weeksPerYear <= 0 || weeksPerYear > 53) {
    throw new Error('Weeks per year must be between 0 and 53.');
  }

  let yearly: number;
  switch (period) {
    case 'yearly':
      yearly = amount;
      break;
    case 'monthly':
      yearly = amount * 12;
      break;
    case 'weekly':
      yearly = amount * weeksPerYear;
      break;
    case 'daily':
      yearly = amount * daysPerWeek * weeksPerYear;
      break;
    case 'hourly':
      yearly = amount * hoursPerWeek * weeksPerYear;
      break;
  }

  assertFinite(yearly, 'Yearly pay');

  const weekly = assertFinite(yearly / weeksPerYear, 'Weekly pay');
  const daily = assertFinite(weekly / daysPerWeek, 'Daily pay');
  const monthly = assertFinite(yearly / 12, 'Monthly pay');
  const hourly = assertFinite(yearly / (hoursPerWeek * weeksPerYear), 'Hourly pay');

  return {
    hourly: roundTo(hourly, 2),
    daily: roundTo(daily, 2),
    weekly: roundTo(weekly, 2),
    monthly: roundTo(monthly, 2),
    yearly: roundTo(yearly, 2),
  };
}
