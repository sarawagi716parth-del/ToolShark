import { useMemo, useState } from 'react';
import {
  calculateRequiredFinalGrade,
  calculateTestGrade,
} from '../../../lib/math/grade-calculator';
import { formatNumber, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';

type GradeMode = 'test' | 'final';

export default function GradeCalculator() {
  const [mode, setMode] = useState<GradeMode>('test');

  // Mode 1: Test grade
  const [earnedInput, setEarnedInput] = useState('45');
  const [totalInput, setTotalInput] = useState('50');

  // Mode 2: Final exam needed
  const [currentInput, setCurrentInput] = useState('85');
  const [targetInput, setTargetInput] = useState('90');
  const [weightInput, setWeightInput] = useState('30');

  const earned = parseNumber(earnedInput);
  const total = parseNumber(totalInput);
  const earnedError =
    earned !== null && earned < 0 ? 'Points earned cannot be negative' : null;
  const totalError =
    total !== null && total <= 0 ? 'Total points must be greater than 0' : null;

  const testResult = useMemo(() => {
    if (earned === null || total === null || earnedError || totalError) {
      return null;
    }
    try {
      return calculateTestGrade(earned, total);
    } catch {
      return null;
    }
  }, [earned, total, earnedError, totalError]);

  const current = parseNumber(currentInput);
  const target = parseNumber(targetInput);
  const weight = parseNumber(weightInput);

  const currentError =
    current !== null && current < 0 ? 'Current grade cannot be negative' : null;
  const targetError =
    target !== null && target < 0 ? 'Target grade cannot be negative' : null;
  const weightError =
    weight !== null && (weight <= 0 || weight > 100)
      ? 'Final exam weight must be between 0% and 100%'
      : null;

  const finalResult = useMemo(() => {
    if (
      current === null ||
      target === null ||
      weight === null ||
      currentError ||
      targetError ||
      weightError
    ) {
      return null;
    }
    try {
      return calculateRequiredFinalGrade(current, target, weight);
    } catch {
      return null;
    }
  }, [current, target, weight, currentError, targetError, weightError]);

  const finalNote = finalResult
    ? finalResult.status === 'not-reachable'
      ? 'Not reachable with a normal score'
      : finalResult.status === 'already-reached'
        ? "You've already reached your target"
        : 'Achievable on your final exam'
    : null;

  return (
    <CalculatorShell
      inputs={
        <>
          <SegmentedToggle
            label="Calculator mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'test', label: 'Test grade' },
              { value: 'final', label: 'What do I need on my final?' },
            ]}
          />
          {mode === 'test' ? (
            <>
              <NumberField
                label="Points earned"
                value={earnedInput}
                onChange={(raw) => setEarnedInput(raw)}
                error={earnedError}
              />
              <NumberField
                label="Total possible points"
                value={totalInput}
                onChange={(raw) => setTotalInput(raw)}
                error={totalError}
              />
            </>
          ) : (
            <>
              <NumberField
                label="Current grade"
                value={currentInput}
                onChange={(raw) => setCurrentInput(raw)}
                suffix="%"
                error={currentError}
              />
              <NumberField
                label="Target grade"
                value={targetInput}
                onChange={(raw) => setTargetInput(raw)}
                suffix="%"
                error={targetError}
              />
              <NumberField
                label="Final exam weight"
                value={weightInput}
                onChange={(raw) => setWeightInput(raw)}
                suffix="%"
                helpText="Between 0% and 100%"
                error={weightError}
              />
            </>
          )}
        </>
      }
      results={
        mode === 'test' ? (
          <ResultPanel
            invalid={!testResult}
            mainLabel="Test score"
            mainValue={
              testResult ? `${formatNumber(testResult.percentage, 2)}%` : ''
            }
            mainCopyText={testResult ? testResult.percentage.toFixed(2) : ''}
            secondary={
              testResult
                ? [
                    {
                      label: 'Letter grade',
                      value: testResult.letterGrade,
                    },
                  ]
                : []
            }
          />
        ) : (
          <ResultPanel
            invalid={!finalResult}
            mainLabel="Score needed on final"
            mainValue={
              finalResult ? `${formatNumber(finalResult.requiredPct, 2)}%` : ''
            }
            mainCopyText={
              finalResult ? finalResult.requiredPct.toFixed(2) : ''
            }
            note={finalNote}
          />
        )
      }
    />
  );
}
