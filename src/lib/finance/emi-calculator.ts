import { roundTo } from '../shared/number';

export type TenureUnit = 'years' | 'months';

export interface EmiYearRow {
  year: number;
  principalPaid: number;
  interestPaid: number;
  closingBalance: number;
}

export interface EmiResult {
  emi: number;
  totalInterest: number;
  totalPayment: number;
  principal: number;
  months: number;
  principalSharePct: number;
  interestSharePct: number;
  schedule: EmiYearRow[];
}

export function resolveTenureMonths(
  tenure: number,
  unit: TenureUnit
): number | null {
  if (!Number.isFinite(tenure) || tenure <= 0) {
    return null;
  }
  const rawMonths = unit === 'years' ? tenure * 12 : tenure;
  const rounded = Math.round(rawMonths);
  if (Math.abs(rawMonths - rounded) > 1e-6) {
    return null;
  }
  if (rounded < 1 || rounded > 600) {
    return null;
  }
  return rounded;
}

export function calculateEmi(
  principal: number,
  annualRatePct: number,
  tenureMonths: number
): EmiResult {
  if (!Number.isFinite(principal) || principal <= 0) {
    throw new Error('Loan amount must be greater than 0.');
  }
  if (!Number.isFinite(annualRatePct) || annualRatePct < 0 || annualRatePct > 50) {
    throw new Error('Annual interest rate must be between 0% and 50%.');
  }
  if (
    !Number.isFinite(tenureMonths) ||
    !Number.isInteger(tenureMonths) ||
    tenureMonths < 1 ||
    tenureMonths > 600
  ) {
    throw new Error('Tenure must be between 1 and 600 months.');
  }

  const monthlyRate = annualRatePct / 12 / 100;
  let emiRaw: number;
  if (monthlyRate === 0) {
    emiRaw = principal / tenureMonths;
  } else {
    const factor = (1 + monthlyRate) ** tenureMonths;
    emiRaw = (principal * monthlyRate * factor) / (factor - 1);
  }

  const totalPaymentRaw = emiRaw * tenureMonths;
  const totalInterestRaw = Math.max(0, totalPaymentRaw - principal);

  const schedule: EmiYearRow[] = [];
  let balance = principal;
  let cumulativeRoundedPrincipal = 0;

  const totalYears = Math.ceil(tenureMonths / 12);
  for (let year = 1; year <= totalYears; year++) {
    const startMonth = (year - 1) * 12 + 1;
    const endMonth = Math.min(year * 12, tenureMonths);
    let yearPrincipal = 0;
    let yearInterest = 0;

    for (let m = startMonth; m <= endMonth; m++) {
      const interestForMonth = balance * monthlyRate;
      const isLastMonth = m === tenureMonths;
      const principalForMonth = isLastMonth
        ? balance
        : Math.min(balance, emiRaw - interestForMonth);

      yearInterest += interestForMonth;
      yearPrincipal += principalForMonth;
      balance = isLastMonth ? 0 : Math.max(0, balance - principalForMonth);
    }

    const isLastYear = year === totalYears;
    const roundedYearPrincipal = isLastYear
      ? roundTo(principal - cumulativeRoundedPrincipal, 2)
      : roundTo(yearPrincipal, 2);
    cumulativeRoundedPrincipal = roundTo(
      cumulativeRoundedPrincipal + roundedYearPrincipal,
      2
    );

    schedule.push({
      year,
      principalPaid: roundedYearPrincipal,
      interestPaid: roundTo(yearInterest, 2),
      closingBalance: isLastYear ? 0 : roundTo(balance, 2),
    });
  }

  const totalPayment = roundTo(totalPaymentRaw, 2);
  const totalInterest = roundTo(totalInterestRaw, 2);
  const principalSharePct =
    totalPaymentRaw > 0 ? roundTo((principal / totalPaymentRaw) * 100, 2) : 100;
  const interestSharePct = roundTo(100 - principalSharePct, 2);

  return {
    emi: roundTo(emiRaw, 2),
    totalInterest,
    totalPayment,
    principal: roundTo(principal, 2),
    months: tenureMonths,
    principalSharePct,
    interestSharePct,
    schedule,
  };
}
