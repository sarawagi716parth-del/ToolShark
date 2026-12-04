import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculateCompoundInterest,
  type CompoundingFrequency,
  type CompoundYearRow,
} from '../../../lib/finance/compound-interest-calculator';
import { getCurrencySymbol } from '../../../lib/shared/currency';
import { formatCurrency, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import DataTable, { type DataTableColumn } from '../../ui/DataTable';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SelectField from '../../ui/SelectField';
import CurrencySelect, { useCurrency } from './CurrencySelect';

const FREQUENCY_OPTIONS = [
  { value: 'yearly', label: 'Yearly (1x/year)' },
  { value: 'half-yearly', label: 'Half-yearly (2x/year)' },
  { value: 'quarterly', label: 'Quarterly (4x/year)' },
  { value: 'monthly', label: 'Monthly (12x/year)' },
  { value: 'daily', label: 'Daily (365x/year)' },
];

function CompoundInterestCalculator() {
  const [currency, setCurrency] = useCurrency();
  const [principalInput, setPrincipalInput] = useState('10,000');
  const [rateInput, setRateInput] = useState('8');
  const [yearsInput, setYearsInput] = useState('10');
  const [frequency, setFrequency] = useState<CompoundingFrequency>('monthly');
  const [contributionInput, setContributionInput] = useState('0');

  const symbol = getCurrencySymbol(currency);
  const principal = parseNumber(principalInput);
  const rate = parseNumber(rateInput);
  const years = parseNumber(yearsInput);
  const contribution = parseNumber(contributionInput);

  const principalError =
    principal !== null && principal < 0 ? 'Principal cannot be negative' : null;
  const rateError =
    rate !== null && (rate < 0 || rate > 100)
      ? 'Annual rate must be between 0% and 100%'
      : null;
  const yearsError =
    years !== null && (!Number.isInteger(years) || years < 1 || years > 100)
      ? 'Years must be a whole number from 1 to 100'
      : null;
  const contributionError =
    contribution !== null && contribution < 0
      ? 'Monthly contribution cannot be negative'
      : null;

  const { result, calcError } = useMemo(() => {
    if (
      principal === null ||
      rate === null ||
      years === null ||
      contribution === null ||
      principalError ||
      rateError ||
      yearsError ||
      contributionError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateCompoundInterest(
          principal,
          rate,
          years,
          frequency,
          contribution
        ),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [
    principal,
    rate,
    years,
    frequency,
    contribution,
    principalError,
    rateError,
    yearsError,
    contributionError,
  ]);

  const columns: DataTableColumn<CompoundYearRow>[] = useMemo(
    () => [
      { key: 'year', header: 'Year', align: 'left' },
      {
        key: 'contributionsSoFar',
        header: 'Contributions so far',
        align: 'right',
        format: (r) => formatCurrency(r.contributionsSoFar, currency),
        csvValue: (r) => r.contributionsSoFar.toFixed(2),
      },
      {
        key: 'interestSoFar',
        header: 'Interest so far',
        align: 'right',
        format: (r) => formatCurrency(r.interestSoFar, currency),
        csvValue: (r) => r.interestSoFar.toFixed(2),
      },
      {
        key: 'balance',
        header: 'Balance',
        align: 'right',
        format: (r) => formatCurrency(r.balance, currency),
        csvValue: (r) => r.balance.toFixed(2),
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
            label="Initial principal"
            value={principalInput}
            onChange={(raw) => setPrincipalInput(raw)}
            prefix={symbol}
            error={principalError}
          />
          <NumberField
            label="Annual interest rate"
            value={rateInput}
            onChange={(raw) => setRateInput(raw)}
            suffix="%"
            error={rateError}
          />
          <NumberField
            label="Time period"
            value={yearsInput}
            onChange={(raw) => setYearsInput(raw)}
            suffix="years"
            helpText="1 to 100 years"
            error={yearsError}
          />
          <SelectField
            label="Compounding frequency"
            value={frequency}
            onChange={(val) => setFrequency(val as CompoundingFrequency)}
            options={FREQUENCY_OPTIONS}
          />
          <NumberField
            label="Monthly contribution (optional)"
            value={contributionInput}
            onChange={(raw) => setContributionInput(raw)}
            prefix={symbol}
            helpText="Added at the end of each month"
            error={contributionError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Final amount"
          mainValue={
            result ? formatCurrency(result.finalAmount, currency) : ''
          }
          mainCopyText={result ? result.finalAmount.toFixed(2) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Total contributed',
                    value: formatCurrency(result.totalContributed, currency),
                    copyText: result.totalContributed.toFixed(2),
                  },
                  {
                    label: 'Total interest earned',
                    value: formatCurrency(result.totalInterestEarned, currency),
                    copyText: result.totalInterestEarned.toFixed(2),
                  },
                ]
              : []
          }
        />
      }
      below={
        result && (
          <DataTable
            title="Year-by-year growth"
            columns={columns}
            rows={result.schedule}
            filename="compound-interest-schedule.csv"
          />
        )
      }
    />
  );
}

export default withToolErrorBoundary(CompoundInterestCalculator);
