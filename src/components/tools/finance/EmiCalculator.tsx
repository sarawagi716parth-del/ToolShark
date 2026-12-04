import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculateEmi,
  resolveTenureMonths,
  type EmiYearRow,
  type TenureUnit,
} from '../../../lib/finance/emi-calculator';
import { getCurrencySymbol } from '../../../lib/shared/currency';
import {
  formatCurrency,
  formatNumber,
  parseNumber,
} from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import DataTable, { type DataTableColumn } from '../../ui/DataTable';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';
import CurrencySelect, { useCurrency } from './CurrencySelect';

function EmiCalculator() {
  const [currency, setCurrency] = useCurrency();
  const [amountInput, setAmountInput] = useState('1,000,000');
  const [rateInput, setRateInput] = useState('10');
  const [tenureInput, setTenureInput] = useState('20');
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>('years');

  const symbol = getCurrencySymbol(currency);

  const amount = parseNumber(amountInput);
  const rate = parseNumber(rateInput);
  const tenureVal = parseNumber(tenureInput);
  const tenureMonths =
    tenureVal !== null ? resolveTenureMonths(tenureVal, tenureUnit) : null;

  const amountError =
    amount !== null && amount <= 0 ? 'Loan amount must be greater than 0' : null;
  const rateError =
    rate !== null && (rate < 0 || rate > 50)
      ? 'Interest rate must be between 0% and 50%'
      : null;
  const tenureError =
    tenureVal !== null && tenureMonths === null
      ? 'Tenure must equal a whole number of months (1 to 600)'
      : null;

  const { result, calcError } = useMemo(() => {
    if (
      amount === null ||
      rate === null ||
      tenureMonths === null ||
      amountError ||
      rateError ||
      tenureError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return { result: calculateEmi(amount, rate, tenureMonths), calcError: null };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [amount, rate, tenureMonths, amountError, rateError, tenureError]);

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
            label="Loan amount"
            value={amountInput}
            onChange={(raw) => setAmountInput(raw)}
            prefix={symbol}
            error={amountError}
          />
          <NumberField
            label="Annual interest rate"
            value={rateInput}
            onChange={(raw) => setRateInput(raw)}
            suffix="%"
            helpText="0% to 50%"
            error={rateError}
          />
          <SegmentedToggle
            label="Tenure unit"
            value={tenureUnit}
            onChange={setTenureUnit}
            options={[
              { value: 'years', label: 'Years' },
              { value: 'months', label: 'Months' },
            ]}
          />
          <NumberField
            label={`Loan tenure (${tenureUnit})`}
            value={tenureInput}
            onChange={(raw) => setTenureInput(raw)}
            suffix={tenureUnit}
            helpText="1 to 600 months total"
            error={tenureError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Monthly EMI"
          mainValue={result ? formatCurrency(result.emi, currency) : ''}
          mainCopyText={result ? result.emi.toFixed(2) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Loan principal',
                    value: formatCurrency(result.principal, currency),
                    copyText: result.principal.toFixed(2),
                  },
                  {
                    label: 'Total interest',
                    value: formatCurrency(result.totalInterest, currency),
                    copyText: result.totalInterest.toFixed(2),
                  },
                  {
                    label: 'Total payment',
                    value: formatCurrency(result.totalPayment, currency),
                    copyText: result.totalPayment.toFixed(2),
                  },
                ]
              : []
          }
        >
          {result && (
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <span>Principal {formatNumber(result.principalSharePct, 2)}%</span>
                <span>Interest {formatNumber(result.interestSharePct, 2)}%</span>
              </div>
              <div
                className="h-3 w-full overflow-hidden rounded-full bg-slate-200 flex"
                role="img"
                aria-label={`Principal ${result.principalSharePct}% vs Interest ${result.interestSharePct}%`}
              >
                <div
                  className="bg-sky-600 h-full"
                  style={{ width: `${result.principalSharePct}%` }}
                />
                <div
                  className="bg-amber-500 h-full"
                  style={{ width: `${result.interestSharePct}%` }}
                />
              </div>
            </div>
          )}
        </ResultPanel>
      }
      below={
        result && (
          <DataTable
            title="Yearly amortization schedule"
            columns={columns}
            rows={result.schedule}
            filename="emi-amortization.csv"
          />
        )
      }
    />
  );
}

export default withToolErrorBoundary(EmiCalculator);
