export type CurrencyCode =
  | 'INR'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'AED'
  | 'CAD'
  | 'AUD'
  | 'SGD';

export interface CurrencyOption {
  code: CurrencyCode;
  name: string;
  symbol: string;
}

export const CURRENCY_STORAGE_KEY = 'toolshark.currency';

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
];

const SUPPORTED_CODES = new Set<string>(
  SUPPORTED_CURRENCIES.map((c) => c.code)
);

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return SUPPORTED_CODES.has(code);
}

export function getCurrencySymbol(code: CurrencyCode): string {
  return (
    SUPPORTED_CURRENCIES.find((c) => c.code === code)?.symbol ?? code
  );
}

/**
 * Returns INR if browser language ends in -IN, otherwise USD.
 */
export function getDefaultCurrency(): CurrencyCode {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.language === 'string' &&
      /-IN$/i.test(navigator.language)
    ) {
      return 'INR';
    }
  } catch {
    // Ignore environment access issues.
  }
  return 'USD';
}

/**
 * Reads the saved currency preference from localStorage, falling back to getDefaultCurrency().
 */
export function getSavedCurrency(): CurrencyCode {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && isSupportedCurrency(saved)) {
        return saved;
      }
    }
  } catch {
    // Ignore localStorage failures (e.g., private mode or SSR).
  }
  return getDefaultCurrency();
}

/**
 * Persists the user's currency preference in localStorage safely.
 */
export function setSavedCurrency(currency: CurrencyCode): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    }
  } catch {
    // Ignore localStorage write errors.
  }
}
