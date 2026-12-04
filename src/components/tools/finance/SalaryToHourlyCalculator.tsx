import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculateSalaryBreakdown,
  type PayPeriod,
} from '../../../lib/finance/salary-to-hourly';
import { getCurrencySymbol } from '../../../lib/shared/currency';
import { formatCurrency, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SelectField from '../../ui/SelectField';
import CurrencySelect, { useCurrency } from './CurrencySelect';

const PERIOD_OPTIONS = [
  { value: 'yearly', label: 'Yearly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'daily', label: 'Daily' },
  { value: 'hourly', label: 'Hourly' },
];

function SalaryToHourlyCalculator() {
  const [currency, setCurrency] = useCurrency();
  const [amountInput, setAmountInput] = useState('52,000');
  const [period, setPeriod] = useState<PayPeriod>('yearly');
  const [hoursInput, setHoursInput] = useState('40');
  const [daysInput, setDaysInput] = useState('5');
  const [weeksInput, setWeeksInput] = useState('52');

  const symbol = getCurrencySymbol(currency);
  const amount = parseNumber(amountInput);
  const hours = parseNumber(hoursInput);
  const days = parseNumber(daysInput);
  const weeks = parseNumber(weeksInput);

  const amountError =
    amount !== null && amount < 0 ? 'Pay amount cannot be negative' : null;
  const hoursError =
    hours !== null && (hours <= 0 || hours > 168)
      ? 'Hours per week must be between 0 and 168'
      : null;
  const daysError =
    days !== null && (days <= 0 || days > 7)
      ? 'Days per week must be between 0 and 7'
      : null;
  const weeksError =
    weeks !== null && (weeks <= 0 || weeks > 53)
      ? 'Weeks per year must be between 0 and 53'
      : null;

  const { result, calcError } = useMemo(() => {
    if (
      amount === null ||
      hours === null ||
      days === null ||
      weeks === null ||
      amountError ||
      hoursError ||
      daysError ||
      weeksError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateSalaryBreakdown(amount, period, hours, days, weeks),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [
    amount,
    period,
    hours,
    days,
    weeks,
    amountError,
    hoursError,
    daysError,
    weeksError,
  ]);

  return (
    <CalculatorShell
      inputs={
        <>
          <CurrencySelect value={currency} onChange={setCurrency} />
          <NumberField
            label="Pay amount"
            value={amountInput}
            onChange={(raw) => setAmountInput(raw)}
            prefix={symbol}
            error={amountError}
          />
          <SelectField
            label="Pay period"
            value={period}
            onChange={(val) => setPeriod(val as PayPeriod)}
            options={PERIOD_OPTIONS}
          />
          <NumberField
            label="Hours per week"
            value={hoursInput}
            onChange={(raw) => setHoursInput(raw)}
            suffix="hrs"
            error={hoursError}
          />
          <NumberField
            label="Days per week"
            value={daysInput}
            onChange={(raw) => setDaysInput(raw)}
            suffix="days"
            error={daysError}
          />
          <NumberField
            label="Weeks per year"
            value={weeksInput}
            onChange={(raw) => setWeeksInput(raw)}
            suffix="wks"
            error={weeksError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Hourly rate"
          mainValue={result ? formatCurrency(result.hourly, currency) : ''}
          mainCopyText={result ? result.hourly.toFixed(2) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Hourly pay',
                    value: formatCurrency(result.hourly, currency),
                    copyText: result.hourly.toFixed(2),
                  },
                  {
                    label: 'Daily pay',
                    value: formatCurrency(result.daily, currency),
                    copyText: result.daily.toFixed(2),
                  },
                  {
                    label: 'Weekly pay',
                    value: formatCurrency(result.weekly, currency),
                    copyText: result.weekly.toFixed(2),
                  },
                  {
                    label: 'Monthly pay',
                    value: formatCurrency(result.monthly, currency),
                    copyText: result.monthly.toFixed(2),
                  },
                  {
                    label: 'Yearly pay',
                    value: formatCurrency(result.yearly, currency),
                    copyText: result.yearly.toFixed(2),
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(SalaryToHourlyCalculator);
