import { roundTo } from '../shared/number';
import { calculateEmi, type EmiYearRow } from './emi-calculator';

export type DownPaymentMode = 'amount' | 'percent';

export interface MortgageResult {
  monthlyPayment: number;
  loanAmount: number;
  downPaymentAmount: number;
  totalInterest: number;
  totalCost: number;
  schedule: EmiYearRow[];
}

export function calculateMortgage(
  homePrice: number,
  downPaymentValue: number,
  downPaymentMode: DownPaymentMode,
  annualRatePct: number,
  termYears: number
): MortgageResult {
  if (!Number.isFinite(homePrice) || homePrice <= 0) {
    throw new Error('Home price must be greater than 0.');
  }
  if (!Number.isFinite(downPaymentValue) || downPaymentValue < 0) {
    throw new Error('Down payment cannot be negative.');
  }

  const downPaymentAmount =
    downPaymentMode === 'percent'
      ? (homePrice * downPaymentValue) / 100
      : downPaymentValue;

  if (downPaymentAmount >= homePrice) {
    throw new Error('Down payment must be less than the home price.');
  }
  if (!Number.isFinite(termYears) || !Number.isInteger(termYears) || termYears < 1 || termYears > 50) {
    throw new Error('Loan term must be a whole number between 1 and 50 years.');
  }

  const loanAmount = homePrice - downPaymentAmount;
  const emiResult = calculateEmi(loanAmount, annualRatePct, termYears * 12);

  return {
    monthlyPayment: emiResult.emi,
    loanAmount: roundTo(loanAmount, 2),
    downPaymentAmount: roundTo(downPaymentAmount, 2),
    totalInterest: emiResult.totalInterest,
    totalCost: roundTo(downPaymentAmount + emiResult.totalPayment, 2),
    schedule: emiResult.schedule,
  };
}
