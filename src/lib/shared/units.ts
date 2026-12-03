import { assertFinite, roundTo } from './number';

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;
export const SQM_PER_SQFT = 0.09290304;
export const LITRES_PER_US_GALLON = 3.785411784;

export interface FeetInches {
  feet: number;
  inches: number;
}

export function feetInchesToCm(feet: number, inches: number): number {
  if (!Number.isFinite(feet) || !Number.isFinite(inches)) {
    throw new Error('Height must be a finite number.');
  }
  return assertFinite((feet * 12 + inches) * CM_PER_IN, 'Height');
}

export function lbToKg(lb: number): number {
  if (!Number.isFinite(lb)) {
    throw new Error('Weight must be a finite number.');
  }
  return assertFinite(lb * KG_PER_LB, 'Weight');
}

export function kgToLb(kg: number): number {
  if (!Number.isFinite(kg)) {
    throw new Error('Weight must be a finite number.');
  }
  return assertFinite(kg / KG_PER_LB, 'Weight');
}

export function cmToFeetInches(cm: number): FeetInches {
  if (!Number.isFinite(cm)) {
    throw new Error('Height must be a finite number.');
  }
  const totalInches = assertFinite(cm / CM_PER_IN, 'Height');
  let feet = Math.floor(totalInches / 12);
  let inches = roundTo(totalInches - feet * 12, 1);
  if (inches >= 12) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches };
}
