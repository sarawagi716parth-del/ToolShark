import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculateConfidenceInterval,
  type ConfidenceLevel,
} from '../../../lib/math/confidence-interval-calculator';
import { formatNumber, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';

function ConfidenceIntervalCalculator() {
  const [meanInput, setMeanInput] = useState('100');
  const [sdInput, setSdInput] = useState('15');
  const [nInput, setNInput] = useState('25');
  const [confidenceLevel, setConfidenceLevel] = useState<'90' | '95' | '99'>(
    '95'
  );

  const mean = parseNumber(meanInput);
  const sd = parseNumber(sdInput);
  const n = parseNumber(nInput);

  const sdError =
    sd !== null && sd < 0 ? 'Standard deviation cannot be negative' : null;
  const nError =
    n !== null && (!Number.isInteger(n) || n < 2)
      ? 'Sample size must be a whole number of at least 2'
      : null;

  const { result, calcError } = useMemo(() => {
    if (mean === null || sd === null || n === null || sdError || nError) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateConfidenceInterval(
          mean,
          sd,
          n,
          Number(confidenceLevel) as ConfidenceLevel
        ),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [mean, sd, n, confidenceLevel, sdError, nError]);

  const intervalText = result
    ? `[${formatNumber(result.lower, 2)}, ${formatNumber(result.upper, 2)}]`
    : '';

  return (
    <CalculatorShell
      inputs={
        <>
          <NumberField
            label="Sample mean"
            value={meanInput}
            onChange={(raw) => setMeanInput(raw)}
          />
          <NumberField
            label="Sample standard deviation (s)"
            value={sdInput}
            onChange={(raw) => setSdInput(raw)}
            error={sdError}
          />
          <NumberField
            label="Sample size (n)"
            value={nInput}
            onChange={(raw) => setNInput(raw)}
            helpText="Whole number >= 2"
            error={nError}
          />
          <SegmentedToggle
            label="Confidence level"
            value={confidenceLevel}
            onChange={setConfidenceLevel}
            options={[
              { value: '90', label: '90%' },
              { value: '95', label: '95%' },
              { value: '99', label: '99%' },
            ]}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel={`${confidenceLevel}% Confidence interval`}
          mainValue={intervalText}
          mainCopyText={
            result ? `[${result.lower.toFixed(2)}, ${result.upper.toFixed(2)}]` : ''
          }
          secondary={
            result
              ? [
                  {
                    label: 'Lower bound',
                    value: formatNumber(result.lower, 2),
                    copyText: result.lower.toFixed(2),
                  },
                  {
                    label: 'Upper bound',
                    value: formatNumber(result.upper, 2),
                    copyText: result.upper.toFixed(2),
                  },
                  {
                    label: 'Margin of error',
                    value: formatNumber(result.marginOfError, 2),
                    copyText: result.marginOfError.toFixed(2),
                  },
                  {
                    label: `Critical value t* (df = ${result.degreesOfFreedom})`,
                    value: formatNumber(result.tStar, 4),
                    copyText: result.tStar.toFixed(4),
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(ConfidenceIntervalCalculator);
