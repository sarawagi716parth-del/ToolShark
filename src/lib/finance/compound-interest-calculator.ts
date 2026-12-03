import { assertFinite, roundTo } from '../shared/number';

export type CompoundingFrequency =
  | 'yearly'
  | 'half-yearly'
  | 'quarterly'
  | 'monthly'
  | 'daily';

export const COMPOUNDING_PERIODS: Record<CompoundingFrequency, number> = {
  yearly: 1,
  'half-yearly': 2,
  quarterly: 4,
  monthly: 12,
  daily: 365,
};

export interface CompoundYearRow {
  year: number;
  contributionsSoFar: number;
  interestSoFar: number;
  balance: number;
}

export interface CompoundInterestResult {
  finalAmount: number;
  totalContributed: number;
  totalInterestEarned: number;
  schedule: CompoundYearRow[];
}

export function calculateCompoundInterest(
  principal: number,
  annualRatePct: number,
  years: number,
  frequency: CompoundingFrequency,
  monthlyContribution = 0
): CompoundInterestResult {
  if (!Number.isFinite(principal) || principal < 0) {
    throw new Error('Principal cannot be negative.');
  }
  if (!Number.isFinite(annualRatePct) || annualRatePct < 0 || annualRatePct > 100) {
    throw new Error('Annual interest rate must be between 0% and 100%.');
  }
  if (!Number.isFinite(years) || !Number.isInteger(years) || years < 1 || years > 100) {
    throw new Error('Time period must be a whole number between 1 and 100 years.');
  }
  if (!Number.isFinite(monthlyContribution) || monthlyContribution < 0) {
    throw new Error('Monthly contribution cannot be negative.');
  }

  const k = COMPOUNDING_PERIODS[frequency];
  const effectiveMonthlyRate = assertFinite(
    (1 + annualRatePct / 100 / k) ** (k / 12) - 1,
    'Effective monthly rate'
  );

  let balance = principal;
  let contributed = principal;
  const schedule: CompoundYearRow[] = [];

  for (let year = 1; year <= years; year++) {
    for (let month = 1; month <= 12; month++) {
      balance = assertFinite(
        balance * (1 + effectiveMonthlyRate) + monthlyContribution,
        'Final amount'
      );
      contributed = assertFinite(
        contributed + monthlyContribution,
        'Total contributed'
      );
    }
    const interestSoFarRaw = assertFinite(
      balance - contributed,
      'Total interest earned'
    );
    const roundedBalance = roundTo(balance, 2);
    const roundedContributed = roundTo(contributed, 2);
    schedule.push({
      year,
      contributionsSoFar: roundedContributed,
      interestSoFar: roundTo(interestSoFarRaw, 2),
      balance: roundedBalance,
    });
  }

  const finalAmount = roundTo(assertFinite(balance, 'Final amount'), 2);
  const totalContributed = roundTo(
    assertFinite(contributed, 'Total contributed'),
    2
  );
  const totalInterestEarned = roundTo(
    assertFinite(balance - contributed, 'Total interest earned'),
    2
  );

  return {
    finalAmount,
    totalContributed,
    totalInterestEarned,
    schedule,
  };
}
