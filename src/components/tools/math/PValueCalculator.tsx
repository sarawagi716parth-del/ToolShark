import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculatePValue,
  type PValueTail,
  type PValueTestType,
} from '../../../lib/math/p-value-calculator';
import { formatNumber, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';

function PValueCalculator() {
  const [testType, setTestType] = useState<PValueTestType>('z');
  const [scoreInput, setScoreInput] = useState('1.96');
  const [dfInput, setDfInput] = useState('10');
  const [tail, setTail] = useState<PValueTail>('two-tailed');

  const score = parseNumber(scoreInput);
  const df = parseNumber(dfInput);

  const dfError =
    testType === 't' && df !== null && df < 1
      ? 'Degrees of freedom must be at least 1'
      : null;

  const { result, calcError } = useMemo(() => {
    if (score === null) return { result: null, calcError: null };
    if (testType === 't' && (df === null || dfError)) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculatePValue(
          testType,
          score,
          tail,
          testType === 't' ? (df ?? undefined) : undefined
        ),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [testType, score, tail, df, dfError]);

  return (
    <CalculatorShell
      inputs={
        <>
          <SegmentedToggle
            label="Test type"
            value={testType}
            onChange={setTestType}
            options={[
              { value: 'z', label: 'z-score (Normal)' },
              { value: 't', label: 't-score (Student t)' },
            ]}
          />
          <NumberField
            label={testType === 'z' ? 'z-score' : 't-score'}
            value={scoreInput}
            onChange={(raw) => setScoreInput(raw)}
          />
          {testType === 't' && (
            <NumberField
              label="Degrees of freedom (df)"
              value={dfInput}
              onChange={(raw) => setDfInput(raw)}
              helpText="Must be at least 1"
              error={dfError}
            />
          )}
          <SegmentedToggle
            label="Tail"
            value={tail}
            onChange={setTail}
            options={[
              { value: 'left', label: 'Left-tailed' },
              { value: 'right', label: 'Right-tailed' },
              { value: 'two-tailed', label: 'Two-tailed' },
            ]}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="p-value"
          mainValue={result ? formatNumber(result.pValue, 4) : ''}
          mainCopyText={result ? result.pValue.toFixed(4) : ''}
          note={
            result
              ? result.significantAt05
                ? 'Significant at 0.05'
                : 'Not significant at 0.05'
              : null
          }
          secondary={
            result
              ? [
                  {
                    label: 'Significance level (alpha = 0.05)',
                    value: result.significantAt05
                      ? 'p < 0.05 (Reject H0)'
                      : 'p >= 0.05 (Fail to reject H0)',
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(PValueCalculator);
