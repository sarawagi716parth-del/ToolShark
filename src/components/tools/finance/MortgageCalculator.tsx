import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { type EmiYearRow } from '../../../lib/finance/emi-calculator';
import {
  calculateMortgage,
  type DownPaymentMode,
} from '../../../lib/finance/mortgage-calculator';
import { getCurrencySymbol } from '../../../lib/shared/currency';
import { formatCurrency, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import DataTable, { type DataTableColumn } from '../../ui/DataTable';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';
import CurrencySelect, { useCurrency } from './CurrencySelect';

function MortgageCalculator() {
  const [currency, setCurrency] = useCurrency();
  const [priceInput, setPriceInput] = useState('300,000');
  const [downInput, setDownInput] = useState('20');
  const [downMode, setDownMode] = useState<DownPaymentMode>('percent');
  const [rateInput, setRateInput] = useState('6.5');
  const [termInput, setTermInput] = useState('30');

  const symbol = getCurrencySymbol(currency);
  const price = parseNumber(priceInput);
  const down = parseNumber(downInput);
  const rate = parseNumber(rateInput);
  const term = parseNumber(termInput);

  const priceError =
    price !== null && price <= 0 ? 'Home price must be greater than 0' : null;
  let downError: string | null = null;
  if (down !== null) {
    if (down < 0) {
      downError = 'Down payment cannot be negative';
    } else if (downMode === 'percent' && down >= 100) {
      downError = 'Down payment must be less than 100%';
    } else if (downMode === 'amount' && price !== null && down >= price) {
      downError = 'Down payment must be less than the home price';
    }
  }
  const rateError =
    rate !== null && (rate < 0 || rate > 50)
      ? 'Annual rate must be between 0% and 50%'
      : null;
  const termError =
    term !== null && (!Number.isInteger(term) || term < 1 || term > 50)
      ? 'Term must be a whole number from 1 to 50 years'
      : null;

  const { result, calcError } = useMemo(() => {
    if (
      price === null ||
      down === null ||
      rate === null ||
      term === null ||
      priceError ||
      downError ||
      rateError ||
      termError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateMortgage(price, down, downMode, rate, term),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [
    price,
    down,
    downMode,
    rate,
    term,
    priceError,
    downError,
    rateError,
    termError,
  ]);

  const columns: DataTableColumn<EmiYearRow>[] = useMemo(
    () => [
      { key: 'year', header: 'Year', align: 'left' },
      {
        key: 'principalPaid',
        header: 'Principal paid',
        align: 'right',
        format: (r) => formatCurrency(r.principalPaid, currency),
        csvValue: (r) => r.principalPaid.toFixed(2),
      },
      {
        key: 'interestPaid',
        header: 'Interest paid',
        align: 'right',
        format: (r) => formatCurrency(r.interestPaid, currency),
        csvValue: (r) => r.interestPaid.toFixed(2),
      },
      {
        key: 'closingBalance',
        header: 'Closing balance',
        align: 'right',
        format: (r) => formatCurrency(r.closingBalance, currency),
        csvValue: (r) => r.closingBalance.toFixed(2),
      },
    ],
    [currency]
  );

  return (
    <CalculatorShell
      inputs={
        <>
          <CurrencySelect value={currency} onChange={setCurrency} />
          <NumberField
            label="Home price"
            value={priceInput}
            onChange={(raw) => setPriceInput(raw)}
            prefix={symbol}
            error={priceError}
          />
          <SegmentedToggle
            label="Down payment type"
            value={downMode}
            onChange={setDownMode}
            options={[
              { value: 'percent', label: 'Percentage (%)' },
              { value: 'amount', label: 'Amount' },
            ]}
          />
          <NumberField
            label="Down payment"
            value={downInput}
            onChange={(raw) => setDownInput(raw)}
            prefix={downMode === 'amount' ? symbol : undefined}
            suffix={downMode === 'percent' ? '%' : undefined}
            error={downError}
          />
          <NumberField
            label="Annual interest rate"
            value={rateInput}
            onChange={(raw) => setRateInput(raw)}
            suffix="%"
            error={rateError}
          />
          <NumberField
            label="Loan term"
            value={termInput}
            onChange={(raw) => setTermInput(raw)}
            suffix="years"
            helpText="1 to 50 years"
            error={termError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Monthly mortgage payment"
          mainValue={
            result ? formatCurrency(result.monthlyPayment, currency) : ''
          }
          mainCopyText={result ? result.monthlyPayment.toFixed(2) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Loan amount',
                    value: formatCurrency(result.loanAmount, currency),
                    copyText: result.loanAmount.toFixed(2),
                  },
                  {
                    label: 'Down payment',
                    value: formatCurrency(result.downPaymentAmount, currency),
                    copyText: result.downPaymentAmount.toFixed(2),
                  },
                  {
                    label: 'Total interest',
                    value: formatCurrency(result.totalInterest, currency),
                    copyText: result.totalInterest.toFixed(2),
                  },
                  {
                    label: 'Total cost',
                    value: formatCurrency(result.totalCost, currency),
                    copyText: result.totalCost.toFixed(2),
                  },
                ]
              : []
          }
        />
      }
      below={
        result && (
          <DataTable
            title="Yearly amortization schedule"
            columns={columns}
            rows={result.schedule}
            filename="mortgage-amortization.csv"
          />
        )
      }
    />
  );
}

export default withToolErrorBoundary(MortgageCalculator);
