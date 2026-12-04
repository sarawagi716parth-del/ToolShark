import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculatePercentageChange,
  calculatePercentOf,
  calculateWhatPercentOf,
} from '../../../lib/math/percentage-calculator';
import { formatNumber, parseNumber } from '../../../lib/shared/number';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';

function PercentageCalculator() {
  // Mode 1: What is X% of Y?
  const [m1PctInput, setM1PctInput] = useState('15');
  const [m1TotalInput, setM1TotalInput] = useState('200');

  // Mode 2: X is what % of Y?
  const [m2PartInput, setM2PartInput] = useState('30');
  const [m2WholeInput, setM2WholeInput] = useState('200');

  // Mode 3: % change from X to Y
  const [m3FromInput, setM3FromInput] = useState('80');
  const [m3ToInput, setM3ToInput] = useState('100');

  const m1Pct = parseNumber(m1PctInput);
  const m1Total = parseNumber(m1TotalInput);
  const { result: m1Result, error: m1Error } = useMemo(() => {
    if (m1Pct === null || m1Total === null) return { result: null, error: null };
    try {
      return { result: calculatePercentOf(m1Pct, m1Total), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [m1Pct, m1Total]);

  const m2Part = parseNumber(m2PartInput);
  const m2Whole = parseNumber(m2WholeInput);
  const m2WholeError =
    m2Whole !== null && m2Whole === 0 ? 'Total value cannot be zero' : null;
  const { result: m2Result, error: m2Error } = useMemo(() => {
    if (m2Part === null || m2Whole === null || m2WholeError) {
      return { result: null, error: null };
    }
    try {
      return { result: calculateWhatPercentOf(m2Part, m2Whole), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [m2Part, m2Whole, m2WholeError]);

  const m3From = parseNumber(m3FromInput);
  const m3To = parseNumber(m3ToInput);
  const m3FromError =
    m3From !== null && m3From === 0
      ? "A change from zero can't be expressed as a percentage"
      : null;
  const { result: m3Result, error: m3Error } = useMemo(() => {
    if (m3From === null || m3To === null || m3FromError) {
      return { result: null, error: null };
    }
    try {
      return { result: calculatePercentageChange(m3From, m3To), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [m3From, m3To, m3FromError]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <section
        aria-label="What is X percent of Y"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4"
      >
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            What is X% of Y?
          </h2>
          <NumberField
            label="Percentage (X)"
            value={m1PctInput}
            onChange={(raw) => setM1PctInput(raw)}
            suffix="%"
          />
          <NumberField
            label="Of value (Y)"
            value={m1TotalInput}
            onChange={(raw) => setM1TotalInput(raw)}
          />
        </div>
        <ResultPanel
          invalid={m1Result === null}
          invalidMessage={m1Error ?? 'Enter valid values to see the result'}
          mainLabel="Result"
          mainValue={m1Result !== null ? formatNumber(m1Result, 2) : ''}
          mainCopyText={m1Result !== null ? String(m1Result) : ''}
        />
      </section>

      <section
        aria-label="X is what percent of Y"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4"
      >
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            X is what % of Y?
          </h2>
          <NumberField
            label="Part (X)"
            value={m2PartInput}
            onChange={(raw) => setM2PartInput(raw)}
          />
          <NumberField
            label="Whole (Y)"
            value={m2WholeInput}
            onChange={(raw) => setM2WholeInput(raw)}
            error={m2WholeError}
          />
        </div>
        <ResultPanel
          invalid={m2Result === null}
          invalidMessage={m2Error ?? 'Enter valid values to see the result'}
          mainLabel="Percentage"
          mainValue={m2Result !== null ? `${formatNumber(m2Result, 2)}%` : ''}
          mainCopyText={m2Result !== null ? m2Result.toFixed(2) : ''}
        />
      </section>

      <section
        aria-label="Percentage change from X to Y"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4"
      >
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            % change from X to Y
          </h2>
          <NumberField
            label="Initial value (X)"
            value={m3FromInput}
            onChange={(raw) => setM3FromInput(raw)}
            error={m3FromError}
          />
          <NumberField
            label="Final value (Y)"
            value={m3ToInput}
            onChange={(raw) => setM3ToInput(raw)}
          />
        </div>
        <ResultPanel
          invalid={m3Result === null}
          invalidMessage={m3Error ?? 'Enter valid values to see the result'}
          mainLabel="Percentage change"
          mainValue={
            m3Result
              ? `${m3Result.changePct > 0 ? '+' : ''}${formatNumber(
                  m3Result.changePct,
                  2
                )}%`
              : ''
          }
          mainCopyText={m3Result ? m3Result.changePct.toFixed(2) : ''}
          note={
            m3Result
              ? m3Result.direction === 'increase'
                ? 'Percentage increase'
                : m3Result.direction === 'decrease'
                  ? 'Percentage decrease'
                  : 'No change'
              : null
          }
          secondary={
            m3Result
              ? [
                  {
                    label: 'Absolute change',
                    value: formatNumber(m3Result.absoluteChange, 2),
                    copyText: String(m3Result.absoluteChange),
                  },
                ]
              : []
          }
        />
      </section>
    </div>
  );
}

export default withToolErrorBoundary(PercentageCalculator);
