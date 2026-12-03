const PLAIN_NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const GROUPED_NUMBER_RE =
  /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d*)?(?:[eE][+-]?\d+)?$/;

/**
 * Throws a clear user-facing error if a computed value overflows to Infinity or NaN.
 */
export function assertFinite(value: number, label: string): number {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} is too large to calculate. Try smaller values.`);
  }
  return value;
}

/**
 * Parses a numeric string, supporting spaces, valid Western/Indian integer
 * comma groupings, decimals, negatives, and scientific notation.
 * Returns null for invalid or non-finite values.
 */
export function parseNumber(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const pattern = trimmed.includes(',') ? GROUPED_NUMBER_RE : PLAIN_NUMBER_RE;
  if (!pattern.test(trimmed)) {
    return null;
  }

  const cleaned = trimmed.replace(/,/g, '');
  const value = Number(cleaned);
  if (!Number.isFinite(value)) {
    return null;
  }
  return value === 0 ? 0 : value;
}

/**
 * Rounds a finite number half away from zero to the given number of decimal places,
 * avoiding binary floating-point rounding drift (e.g. roundTo(1.005, 2) === 1.01).
 * Non-finite inputs (Infinity, -Infinity, NaN) are returned unchanged.
 */
export function roundTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) {
    return value;
  }
  const d = Math.max(0, Math.trunc(decimals));
  if (value === 0) {
    return 0;
  }
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);

  const [coeff, expStr] = abs.toExponential().split('e');
  const exp = Number(expStr);
  if (exp + d > 308) {
    return value;
  }

  const shifted = Number(`${coeff}e${exp + d}`);
  if (!Number.isFinite(shifted)) {
    return value;
  }
  const rounded = Math.round(shifted);
  if (rounded === 0) {
    return 0;
  }

  const [rCoeff, rExpStr] = rounded.toExponential().split('e');
  const rExp = Number(rExpStr);
  const unshifted = Number(`${rCoeff}e${rExp - d}`);
  const result = sign * unshifted;
  return result === 0 ? 0 : result;
}

/**
 * Formats a finite number using Intl.NumberFormat with fixed decimal places.
 * Returns "—" for non-finite inputs.
 */
export function formatNumber(
  value: number,
  decimals = 2,
  locale?: string
): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  const d = Math.max(0, Math.trunc(decimals));
  const rounded = roundTo(value, d);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  }).format(rounded);
}

/**
 * Formats a monetary value using Intl.NumberFormat for the chosen currency code.
 * Returns "—" for non-finite inputs.
 */
export function formatCurrency(
  value: number,
  currency: string,
  locale?: string
): string {
  if (!Number.isFinite(value)) {
    return '—';
  }
  const rounded = roundTo(value, 2);
  const resolvedLocale = locale ?? (currency === 'INR' ? 'en-IN' : 'en-US');
  return new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rounded);
}
