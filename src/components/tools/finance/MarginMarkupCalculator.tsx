import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculateMarginMarkup,
  type MarginMarkupMode,
} from '../../../lib/finance/margin-markup-calculator';
import { getCurrencySymbol } from '../../../lib/shared/currency';
import {
  formatCurrency,
  formatNumber,
  parseNumber,
} from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SelectField from '../../ui/SelectField';
import CurrencySelect, { useCurrency } from './CurrencySelect';

const MODE_OPTIONS = [
  { value: 'cost-price', label: 'Cost + Selling Price' },
  { value: 'cost-margin', label: 'Cost + Margin %' },
  { value: 'cost-markup', label: 'Cost + Markup %' },
  { value: 'price-margin', label: 'Selling Price + Margin %' },
];

function MarginMarkupCalculator() {
  const [currency, setCurrency] = useCurrency();
  const [mode, setMode] = useState<MarginMarkupMode>('cost-price');
  const [firstInput, setFirstInput] = useState('50');
  const [secondInput, setSecondInput] = useState('80');

  const symbol = getCurrencySymbol(currency);
  const first = parseNumber(firstInput);
  const second = parseNumber(secondInput);

  const firstLabel =
    mode === 'price-margin' ? 'Selling price' : 'Cost';
  const secondLabel =
    mode === 'cost-price'
      ? 'Selling price'
      : mode === 'cost-markup'
        ? 'Markup %'
        : 'Margin %';

  const firstError =
    first !== null && first <= 0
      ? `${firstLabel} must be greater than 0`
      : null;

  let secondError: string | null = null;
  if (second !== null) {
    if (mode === 'cost-price' && second <= 0) {
      secondError = 'Selling price must be greater than 0';
    } else if (
      (mode === 'cost-margin' || mode === 'price-margin') &&
      second >= 100
    ) {
      secondError = 'Margin must be below 100%';
    } else if (mode === 'cost-markup' && second <= -100) {
      secondError = 'Markup must be greater than -100%';
    }
  }

  const { result, calcError } = useMemo(() => {
    if (first === null || second === null || firstError || secondError) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateMarginMarkup(mode, first, second),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [mode, first, second, firstError, secondError]);

  return (
    <CalculatorShell
      inputs={
        <>
          <CurrencySelect value={currency} onChange={setCurrency} />
          <SelectField
            label="Known values"
            value={mode}
            onChange={(val) => setMode(val as MarginMarkupMode)}
            options={MODE_OPTIONS}
          />
          <NumberField
            label={firstLabel}
            value={firstInput}
            onChange={(raw) => setFirstInput(raw)}
            prefix={symbol}
            error={firstError}
          />
          <NumberField
            label={secondLabel}
            value={secondInput}
            onChange={(raw) => setSecondInput(raw)}
            prefix={mode === 'cost-price' ? symbol : undefined}
            suffix={mode !== 'cost-price' ? '%' : undefined}
            error={secondError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Profit margin"
          mainValue={result ? `${formatNumber(result.marginPct, 2)}%` : ''}
          mainCopyText={result ? result.marginPct.toFixed(2) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Cost',
                    value: formatCurrency(result.cost, currency),
                    copyText: result.cost.toFixed(2),
                  },
                  {
                    label: 'Selling price',
                    value: formatCurrency(result.price, currency),
                    copyText: result.price.toFixed(2),
                  },
                  {
                    label: 'Gross profit',
                    value: formatCurrency(result.profit, currency),
                    copyText: result.profit.toFixed(2),
                  },
                  {
                    label: 'Margin %',
                    value: `${formatNumber(result.marginPct, 2)}%`,
                    copyText: result.marginPct.toFixed(2),
                  },
                  {
                    label: 'Markup %',
                    value: `${formatNumber(result.markupPct, 2)}%`,
                    copyText: result.markupPct.toFixed(2),
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(MarginMarkupCalculator);
