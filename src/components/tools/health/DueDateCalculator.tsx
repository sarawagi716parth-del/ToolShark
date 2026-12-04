import { useEffect, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { calculateDueDate } from '../../../lib/health/due-date-calculator';
import { addDays, parseIsoDate, toIsoDate } from '../../../lib/shared/dates';
import { parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import DateField from '../../ui/DateField';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';

function DueDateCalculator() {
  const [todayIso, setTodayIso] = useState('2026-06-01');
  const [lmpInput, setLmpInput] = useState('2026-01-01');
  const [cycleInput, setCycleInput] = useState('28');

  useEffect(() => {
    const now = new Date();
    const localToday = {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
    setTodayIso(toIsoDate(localToday));
    setLmpInput(toIsoDate(addDays(localToday, -140)));
  }, []);

  const lmpDate = parseIsoDate(lmpInput);
  const todayDate = parseIsoDate(todayIso);
  const cycleVal = parseNumber(cycleInput);

  const cycleError =
    cycleVal !== null &&
    (!Number.isInteger(cycleVal) || cycleVal < 21 || cycleVal > 45)
      ? 'Cycle length must be a whole number from 21 to 45 days'
      : null;

  const { result, calcError } = useMemo(() => {
    if (!lmpDate || !todayDate || cycleVal === null || cycleError) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateDueDate(lmpDate, cycleVal, todayDate),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [lmpDate, todayDate, cycleVal, cycleError]);

  return (
    <CalculatorShell
      inputs={
        <>
          <DateField
            label="First day of last period"
            value={lmpInput}
            onChange={setLmpInput}
          />
          <NumberField
            label="Average cycle length"
            value={cycleInput}
            onChange={(raw) => setCycleInput(raw)}
            suffix="days"
            helpText="Usually 28 days (21 to 45 allowed)"
            error={cycleError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Estimated due date"
          mainValue={result ? result.dueDateFormatted : ''}
          mainCopyText={result ? result.dueDateIso : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Current gestational age',
                    value: `${result.weeksPregnant} weeks ${result.daysRemainder} days`,
                  },
                  {
                    label: 'Trimester',
                    value:
                      result.trimester === 1
                        ? 'First trimester'
                        : result.trimester === 2
                          ? 'Second trimester'
                          : 'Third trimester',
                  },
                  {
                    label: 'Days remaining',
                    value:
                      result.daysRemaining >= 0
                        ? `${result.daysRemaining} days`
                        : `${Math.abs(result.daysRemaining)} days past due date`,
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(DueDateCalculator);
