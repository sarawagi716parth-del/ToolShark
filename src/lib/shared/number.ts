/**
 * Parses a numeric string, supporting spaces, Western/Indian commas, decimals,
 * negatives, and scientific notation. Returns null for invalid or non-finite values.
 */
export function parseNumber(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }
  if (/^,|,$/.test(trimmed)) {
    return null;
  }
  const cleaned = trimmed.replace(/,/g, '');
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  if (!Number.isFinite(value)) {
    return null;
  }
  return value === 0 ? 0 : value;
}

/**
 * Rounds a finite number half away from zero to the given number of decimal places,
 * avoiding binary floating-point rounding drift (e.g. roundTo(1.005, 2) === 1.01).
 */
export function roundTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) {
    return 0;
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
 */
export function formatNumber(
  value: number,
  decimals = 2,
  locale?: string
): string {
  if (!Number.isFinite(value)) {
    return '0';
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
 */
export function formatCurrency(
  value: number,
  currency: string,
  locale?: string
): string {
  if (!Number.isFinite(value)) {
    return formatCurrency(0, currency, locale);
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
