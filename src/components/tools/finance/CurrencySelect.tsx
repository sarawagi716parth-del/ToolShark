import { useEffect, useState } from 'react';
import {
  getSavedCurrency,
  setSavedCurrency,
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
  isSupportedCurrency,
} from '../../../lib/shared/currency';
import SelectField from '../../ui/SelectField';

const CURRENCY_OPTIONS = SUPPORTED_CURRENCIES.map((c) => ({
  value: c.code,
  label: `${c.code} (${c.symbol}) — ${c.name}`,
}));

export function useCurrency(): [CurrencyCode, (next: CurrencyCode) => void] {
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');

  useEffect(() => {
    setCurrencyState(getSavedCurrency());
  }, []);

  const updateCurrency = (next: CurrencyCode) => {
    setCurrencyState(next);
    setSavedCurrency(next);
  };

  return [currency, updateCurrency];
}

export interface CurrencySelectProps {
  value: CurrencyCode;
  onChange: (next: CurrencyCode) => void;
}

export default function CurrencySelect({
  value,
  onChange,
}: CurrencySelectProps) {
  return (
    <SelectField
      label="Currency"
      value={value}
      onChange={(next) => {
        if (isSupportedCurrency(next)) {
          onChange(next);
        }
      }}
      options={CURRENCY_OPTIONS}
    />
  );
}
