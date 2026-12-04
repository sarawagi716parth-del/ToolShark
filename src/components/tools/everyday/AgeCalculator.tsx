import { useEffect, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { calculateAge } from '../../../lib/everyday/age-calculator';
import { parseIsoDate, toIsoDate } from '../../../lib/shared/dates';
import { formatNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import DateField from '../../ui/DateField';
import ResultPanel from '../../ui/ResultPanel';

function AgeCalculator() {
  const [birthInput, setBirthInput] = useState('1995-08-15');
  const [asOfInput, setAsOfInput] = useState('2026-12-04');

  useEffect(() => {
    const now = new Date();
    setAsOfInput(
      toIsoDate({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
      })
    );
  }, []);

  const birthDate = parseIsoDate(birthInput);
  const asOfDate = parseIsoDate(asOfInput);

  const { result, calcError } = useMemo(() => {
    if (!birthDate || !asOfDate) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateAge(birthDate, asOfDate),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [birthDate, asOfDate]);

  return (
    <CalculatorShell
      inputs={
        <>
          <DateField
            label="Date of birth"
            value={birthInput}
            onChange={setBirthInput}
          />
          <DateField
            label="Age on date"
            value={asOfInput}
            onChange={setAsOfInput}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Exact age"
          mainValue={result ? result.formatted : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Total months',
                    value: `${formatNumber(result.totalMonths, 0)} months, ${result.days} ${
                      result.days === 1 ? 'day' : 'days'
                    }`,
                  },
                  {
                    label: 'Total weeks',
                    value: `${formatNumber(result.totalWeeks, 0)} weeks`,
                  },
                  {
                    label: 'Total days',
                    value: `${formatNumber(result.totalDays, 0)} days`,
                    copyText: String(result.totalDays),
                  },
                  {
                    label: 'Next birthday',
                    value: `${result.nextBirthdayFormatted} (${
                      result.daysUntilNextBirthday === 0
                        ? 'Today!'
                        : `${result.daysUntilNextBirthday} ${
                            result.daysUntilNextBirthday === 1 ? 'day' : 'days'
                          }`
                    })`,
                    copyText: result.nextBirthdayIso,
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(AgeCalculator);
