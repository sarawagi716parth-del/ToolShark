import { assertFinite, parseNumber } from '../shared/number';

/**
 * Counts significant figures directly from a numeric string representation
 * so trailing zeros are preserved. Returns null for invalid numeric strings.
 */
export function countSignificantFigures(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }
  const cleaned = trimmed.replace(/,/g, '');
  if (/^,|,$/.test(trimmed)) {
    return null;
  }
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }

  // Scientific notation: count significant figures in the coefficient only.
  const [coeffRaw] = cleaned.split(/[eE]/);
  const coeff = coeffRaw.replace(/^[+-]/, '');
  const hasDecimal = coeff.includes('.');
  const digits = coeff.replace('.', '');

  const firstNonZero = digits.search(/[1-9]/);
  if (firstNonZero === -1) {
    // All zeros (e.g. "0", "0.00"): "0" has 1 significant figure.
    return 1;
  }

  const fromFirstNonZero = digits.slice(firstNonZero);
  if (hasDecimal) {
    return fromFirstNonZero.length;
  }
  return fromFirstNonZero.replace(/0+$/, '').length;
}

/**
 * Rounds a number (or numeric string) to N significant figures and returns
 * a formatted string without losing trailing zeros.
 */
export function roundToSigFigs(
  input: string | number,
  sigFigs: number
): string {
  if (!Number.isInteger(sigFigs) || sigFigs < 1 || sigFigs > 21) {
    throw new Error('Significant figures must be a whole number from 1 to 21.');
  }

  const value = typeof input === 'number' ? input : parseNumber(input);
  if (value === null || !Number.isFinite(value)) {
    throw new Error('Enter a valid finite number.');
  }
  assertFinite(value, 'Number');

  if (value === 0) {
    return sigFigs === 1 ? '0' : `0.${'0'.repeat(sigFigs - 1)}`;
  }

  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const [coeff, expStr] = abs.toExponential().split('e');
  let exp = Number(expStr);

  let roundedInt = Math.round(Number(`${coeff}e${sigFigs - 1}`));
  const limit = 10 ** sigFigs;
  if (roundedInt >= limit) {
    roundedInt = Math.round(roundedInt / 10);
    exp += 1;
  }

  const digitStr = String(roundedInt);

  if (exp >= sigFigs - 1) {
    if (exp >= 21) {
      const mantissa =
        sigFigs > 1 ? `${digitStr[0]}.${digitStr.slice(1)}` : digitStr;
      return `${sign}${mantissa}e+${exp}`;
    }
    return `${sign}${digitStr}${'0'.repeat(exp - (sigFigs - 1))}`;
  }

  if (exp >= 0) {
    const intPart = digitStr.slice(0, exp + 1);
    const fracPart = digitStr.slice(exp + 1);
    return fracPart ? `${sign}${intPart}.${fracPart}` : `${sign}${intPart}`;
  }

  if (exp <= -7) {
    const mantissa =
      sigFigs > 1 ? `${digitStr[0]}.${digitStr.slice(1)}` : digitStr;
    return `${sign}${mantissa}e${exp}`;
  }

  return `${sign}0.${'0'.repeat(-exp - 1)}${digitStr}`;
}
