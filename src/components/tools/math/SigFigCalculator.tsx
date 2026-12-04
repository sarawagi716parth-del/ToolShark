import { useId, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  countSignificantFigures,
  roundToSigFigs,
} from '../../../lib/math/sig-fig-calculator';
import { parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';

type SigFigMode = 'count' | 'round';

function SigFigCalculator() {
  const [mode, setMode] = useState<SigFigMode>('count');
  const [textInput, setTextInput] = useState('0.00450');
  const [roundNumInput, setRoundNumInput] = useState('123456');
  const [sigFigsInput, setSigFigsInput] = useState('3');
  const textFieldId = useId();

  const countedSigFigs = useMemo(
    () => countSignificantFigures(textInput),
    [textInput]
  );

  const roundNum = parseNumber(roundNumInput);
  const sigFigsCount = parseNumber(sigFigsInput);
  const sigFigsError =
    sigFigsCount !== null &&
    (!Number.isInteger(sigFigsCount) || sigFigsCount < 1 || sigFigsCount > 21)
      ? 'Significant figures must be a whole number from 1 to 21'
      : null;

  const { result: roundedString, error: roundError } = useMemo(() => {
    if (roundNum === null || sigFigsCount === null || sigFigsError) {
      return { result: null, error: null };
    }
    try {
      return { result: roundToSigFigs(roundNum, sigFigsCount), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [roundNum, sigFigsCount, sigFigsError]);

  const countError =
    countedSigFigs === null ? 'Enter a valid number (e.g. 0.00450 or 1.200e3)' : null;

  return (
    <CalculatorShell
      inputs={
        <>
          <SegmentedToggle
            label="Mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'count', label: 'Count sig figs' },
              { value: 'round', label: 'Round to N sig figs' },
            ]}
          />
          {mode === 'count' ? (
            <div>
              <label
                htmlFor={textFieldId}
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Number (preserves trailing zeros)
              </label>
              <input
                id={textFieldId}
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="e.g. 0.00450, 1200., 1.200e3"
                aria-invalid={Boolean(countError)}
                className={`w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 shadow-xs focus:outline-2 focus:outline-offset-0 ${
                  countError
                    ? 'border-red-400 focus:border-red-500 focus:outline-red-500'
                    : 'border-slate-300 focus:border-sky-600 focus:outline-sky-600'
                }`}
              />
              <p className="mt-1 text-xs text-slate-500">
                Supports decimals and scientific notation like 1.200e3.
              </p>
              {countError && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {countError}
                </p>
              )}
            </div>
          ) : (
            <>
              <NumberField
                label="Number to round"
                value={roundNumInput}
                onChange={(raw) => setRoundNumInput(raw)}
              />
              <NumberField
                label="Significant figures (N)"
                value={sigFigsInput}
                onChange={(raw) => setSigFigsInput(raw)}
                helpText="Whole number from 1 to 21"
                error={sigFigsError}
              />
            </>
          )}
        </>
      }
      results={
        mode === 'count' ? (
          <ResultPanel
            invalid={countedSigFigs === null}
            mainLabel="Significant figures"
            mainValue={countedSigFigs !== null ? String(countedSigFigs) : ''}
            secondary={
              countedSigFigs !== null
                ? [
                    {
                      label: 'Input inspected',
                      value: textInput.trim(),
                    },
                  ]
                : []
            }
          />
        ) : (
          <ResultPanel
            invalid={roundedString === null}
            invalidMessage={roundError ?? 'Enter valid values to see the result'}
            mainLabel={`Rounded to ${sigFigsInput.trim() || 'N'} significant figures`}
            mainValue={roundedString ?? ''}
          />
        )
      }
    />
  );
}

export default withToolErrorBoundary(SigFigCalculator);
