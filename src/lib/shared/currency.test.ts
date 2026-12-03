import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CURRENCY_STORAGE_KEY,
  getCurrencySymbol,
  getDefaultCurrency,
  getSavedCurrency,
  isSupportedCurrency,
  setSavedCurrency,
  SUPPORTED_CURRENCIES,
} from './currency';

describe('currency preferences', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('exposes the 8 required currencies', () => {
    expect(SUPPORTED_CURRENCIES.map((c) => c.code)).toEqual([
      'INR',
      'USD',
      'EUR',
      'GBP',
      'AED',
      'CAD',
      'AUD',
      'SGD',
    ]);
    expect(isSupportedCurrency('INR')).toBe(true);
    expect(isSupportedCurrency('XYZ')).toBe(false);
    expect(getCurrencySymbol('INR')).toBe('₹');
    expect(getCurrencySymbol('USD')).toBe('$');
  });

  it('defaults to INR when navigator.language ends in -IN and USD otherwise', () => {
    vi.stubGlobal('navigator', { language: 'en-IN' });
    expect(getDefaultCurrency()).toBe('INR');

    vi.stubGlobal('navigator', { language: 'hi-IN' });
    expect(getDefaultCurrency()).toBe('INR');

    vi.stubGlobal('navigator', { language: 'en-US' });
    expect(getDefaultCurrency()).toBe('USD');
  });

  it('reads and writes localStorage safely without throwing on errors', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    });
    vi.stubGlobal('navigator', { language: 'en-US' });

    expect(getSavedCurrency()).toBe('USD');
    setSavedCurrency('EUR');
    expect(store.get(CURRENCY_STORAGE_KEY)).toBe('EUR');
    expect(getSavedCurrency()).toBe('EUR');

    store.set(CURRENCY_STORAGE_KEY, 'INVALID');
    expect(getSavedCurrency()).toBe('USD');

    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('blocked');
        },
      },
    });
    expect(() => setSavedCurrency('GBP')).not.toThrow();
    expect(getSavedCurrency()).toBe('USD');
  });
});
