import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculateRoi,
  type RoiPeriodUnit,
} from '../../../lib/finance/roi-calculator';
import { getCurrencySymbol } from '../../../lib/shared/currency';
import {
  formatCurrency,
  formatNumber,
  parseNumber,
} from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';
import CurrencySelect, { useCurrency } from './CurrencySelect';

function RoiCalculator() {
  const [currency, setCurrency] = useCurrency();
  const [investedInput, setInvestedInput] = useState('1,000');
  const [returnedInput, setReturnedInput] = useState('1,500');
  const [periodInput, setPeriodInput] = useState('3');
  const [periodUnit, setPeriodUnit] = useState<RoiPeriodUnit>('years');

  const symbol = getCurrencySymbol(currency);
  const invested = parseNumber(investedInput);
  const returned = parseNumber(returnedInput);
  const period = parseNumber(periodInput);

  const investedError =
    invested !== null && invested <= 0
      ? 'Amount invested must be greater than 0'
      : null;
  const returnedError =
    returned !== null && returned < 0
      ? 'Amount returned cannot be negative'
      : null;
  const periodError =
    period !== null && period <= 0
      ? 'Investment period must be greater than 0'
      : null;

  const { result, calcError } = useMemo(() => {
    if (
      invested === null ||
      returned === null ||
      period === null ||
      investedError ||
      returnedError ||
      periodError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateRoi(invested, returned, period, periodUnit),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [
    invested,
    returned,
    period,
    periodUnit,
    investedError,
    returnedError,
    periodError,
  ]);

  return (
    <CalculatorShell
      inputs={
        <>
          <CurrencySelect value={currency} onChange={setCurrency} />
          <NumberField
            label="Amount invested"
            value={investedInput}
            onChange={(raw) => setInvestedInput(raw)}
            prefix={symbol}
            error={investedError}
          />
          <NumberField
            label="Amount returned"
            value={returnedInput}
            onChange={(raw) => setReturnedInput(raw)}
            prefix={symbol}
            error={returnedError}
          />
          <SegmentedToggle
            label="Period unit"
            value={periodUnit}
            onChange={setPeriodUnit}
            options={[
              { value: 'years', label: 'Years' },
              { value: 'months', label: 'Months' },
            ]}
          />
          <NumberField
            label={`Investment period (${periodUnit})`}
            value={periodInput}
            onChange={(raw) => setPeriodInput(raw)}
            suffix={periodUnit}
            error={periodError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Return on Investment (ROI)"
          mainValue={result ? `${formatNumber(result.roiPct, 2)}%` : ''}
          mainCopyText={result ? result.roiPct.toFixed(2) : ''}
          secondary={
            result
              ? [
                  {
                    label: result.gainOrLoss >= 0 ? 'Net gain' : 'Net loss',
                    value: formatCurrency(result.gainOrLoss, currency),
                    copyText: result.gainOrLoss.toFixed(2),
                  },
                  {
                    label: 'Annualized ROI',
                    value: `${formatNumber(result.annualizedRoiPct, 2)}%`,
                    copyText: result.annualizedRoiPct.toFixed(2),
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(RoiCalculator);
