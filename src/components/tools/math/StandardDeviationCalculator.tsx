import { useId, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculateStatistics,
  parseNumberList,
} from '../../../lib/math/standard-deviation-calculator';
import { formatNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import ResultPanel from '../../ui/ResultPanel';

function StandardDeviationCalculator() {
  const [rawInput, setRawInput] = useState('2, 4, 4, 4, 5, 5, 7, 9');
  const textareaId = useId();

  const parsed = useMemo(() => parseNumberList(rawInput), [rawInput]);

  const { stats, calcError } = useMemo(() => {
    if (parsed.values.length === 0) return { stats: null, calcError: null };
    try {
      return { stats: calculateStatistics(parsed.values), calcError: null };
    } catch (err) {
      return {
        stats: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [parsed.values]);

  const sampleSdText =
    stats === null
      ? ''
      : stats.sampleStdDev !== null
        ? formatNumber(stats.sampleStdDev, 4)
        : 'Needs at least 2 values';

  const sampleVarText =
    stats === null
      ? ''
      : stats.sampleVariance !== null
        ? formatNumber(stats.sampleVariance, 4)
        : 'Needs at least 2 values';

  return (
    <CalculatorShell
      inputs={
        <div>
          <label
            htmlFor={textareaId}
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Numbers
          </label>
          <textarea
            id={textareaId}
            rows={6}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="2, 4, 4, 4, 5, 5, 7, 9"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Separate numbers with commas, spaces, semicolons or new lines. Don&apos;t use thousands separators (write 1000, not 1,000).
          </p>
          <p className="mt-2 text-xs text-slate-600">
            Numbers read: <span className="font-semibold">{parsed.values.length}</span>
          </p>
          {parsed.ignoredTokens.length > 0 && (
            <p className="mt-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5 break-words">
              Ignored non-numeric tokens: {parsed.ignoredTokens.join(', ')}
            </p>
          )}
          {parsed.values.length === 0 && (
            <p role="alert" className="mt-1 text-xs font-medium text-red-600">
              Enter at least one valid number
            </p>
          )}
        </div>
      }
      results={
        <ResultPanel
          invalid={!stats}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Sample standard deviation (s)"
          mainValue={sampleSdText}
          mainCopyText={
            stats?.sampleStdDev !== null && stats?.sampleStdDev !== undefined
              ? String(stats.sampleStdDev)
              : sampleSdText
          }
          secondary={
            stats
              ? [
                  {
                    label: 'Count (n)',
                    value: String(stats.count),
                  },
                  {
                    label: 'Sum',
                    value: formatNumber(stats.sum, 4),
                    copyText: String(stats.sum),
                  },
                  {
                    label: 'Mean',
                    value: formatNumber(stats.mean, 4),
                    copyText: String(stats.mean),
                  },
                  {
                    label: 'Median',
                    value: formatNumber(stats.median, 4),
                    copyText: String(stats.median),
                  },
                  {
                    label: 'Min',
                    value: formatNumber(stats.min, 4),
                    copyText: String(stats.min),
                  },
                  {
                    label: 'Max',
                    value: formatNumber(stats.max, 4),
                    copyText: String(stats.max),
                  },
                  {
                    label: 'Range',
                    value: formatNumber(stats.range, 4),
                    copyText: String(stats.range),
                  },
                  {
                    label: 'Population std. dev. (sigma)',
                    value: formatNumber(stats.populationStdDev, 4),
                    copyText: String(stats.populationStdDev),
                  },
                  {
                    label: 'Sample std. dev. (s)',
                    value: sampleSdText,
                    copyText:
                      stats.sampleStdDev !== null
                        ? String(stats.sampleStdDev)
                        : sampleSdText,
                  },
                  {
                    label: 'Population variance',
                    value: formatNumber(stats.populationVariance, 4),
                    copyText: String(stats.populationVariance),
                  },
                  {
                    label: 'Sample variance',
                    value: sampleVarText,
                    copyText:
                      stats.sampleVariance !== null
                        ? String(stats.sampleVariance)
                        : sampleVarText,
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(StandardDeviationCalculator);
