import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { calculateDateDifference } from '../../../lib/everyday/date-difference-calculator';
import { parseIsoDate } from '../../../lib/shared/dates';
import { formatNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import DateField from '../../ui/DateField';
import ResultPanel from '../../ui/ResultPanel';

function DateDifferenceCalculator() {
  const [startInput, setStartInput] = useState('2026-01-01');
  const [endInput, setEndInput] = useState('2026-12-31');
  const [includeEndDate, setIncludeEndDate] = useState(false);
  const [workingDaysOnly, setWorkingDaysOnly] = useState(false);

  const startDate = parseIsoDate(startInput);
  const endDate = parseIsoDate(endInput);

  const { result, calcError } = useMemo(() => {
    if (!startDate || !endDate) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateDateDifference(
          startDate,
          endDate,
          includeEndDate,
          workingDaysOnly
        ),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [startDate, endDate, includeEndDate, workingDaysOnly]);

  return (
    <CalculatorShell
      inputs={
        <>
          <DateField
            label="Start date"
            value={startInput}
            onChange={setStartInput}
          />
          <DateField
            label="End date"
            value={endInput}
            onChange={setEndInput}
          />
          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeEndDate}
                onChange={(e) => setIncludeEndDate(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Include end date (+1 day)</span>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={workingDaysOnly}
                onChange={(e) => setWorkingDaysOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Count working days only (Mon to Fri)</span>
            </label>
          </div>
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Total days"
          mainValue={
            result
              ? `${formatNumber(result.totalDays, 0)} ${
                  result.totalDays === 1 ? 'day' : 'days'
                }`
              : ''
          }
          mainCopyText={result ? String(result.totalDays) : ''}
          note={result?.swapped ? 'Dates were swapped' : null}
          secondary={
            result
              ? [
                  {
                    label: 'Years, months, days',
                    value: result.spanFormatted,
                  },
                  {
                    label: 'Weeks + days',
                    value: `${formatNumber(result.weeks, 0)} ${
                      result.weeks === 1 ? 'week' : 'weeks'
                    }, ${result.remainderDays} ${
                      result.remainderDays === 1 ? 'day' : 'days'
                    }`,
                  },
                  ...(result.workingDays !== null
                    ? [
                        {
                          label: 'Working days (Mon–Fri)',
                          value: `${formatNumber(result.workingDays, 0)} ${
                            result.workingDays === 1 ? 'day' : 'days'
                          }`,
                          copyText: String(result.workingDays),
                        },
                      ]
                    : []),
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(DateDifferenceCalculator);
