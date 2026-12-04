import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { type BiologicalSex } from '../../../lib/health/bmr-calculator';
import {
  ACTIVITY_LEVELS,
  type ActivityLevelId,
  calculateCalories,
} from '../../../lib/health/calorie-calculator';
import { formatNumber, parseNumber, roundTo } from '../../../lib/shared/number';
import {
  cmToFeetInches,
  feetInchesToCm,
  kgToLb,
  lbToKg,
} from '../../../lib/shared/units';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';
import SelectField from '../../ui/SelectField';

type UnitSystem = 'metric' | 'imperial';

const ACTIVITY_OPTIONS = ACTIVITY_LEVELS.map((lvl) => ({
  value: lvl.id,
  label: `${lvl.label} — ${lvl.description}`,
}));

function CalorieCalculator() {
  const [unit, setUnit] = useState<UnitSystem>('metric');
  const [sex, setSex] = useState<BiologicalSex>('male');
  const [ageInput, setAgeInput] = useState('30');
  const [weightInput, setWeightInput] = useState('70');
  const [heightCmInput, setHeightCmInput] = useState('175');
  const [feetInput, setFeetInput] = useState('5');
  const [inchesInput, setInchesInput] = useState('9');
  const [activity, setActivity] = useState<ActivityLevelId>('moderate');

  const handleUnitChange = (next: UnitSystem) => {
    if (next === unit) return;
    if (next === 'imperial') {
      const kg = parseNumber(weightInput);
      if (kg !== null && kg > 0) setWeightInput(String(roundTo(kgToLb(kg), 1)));
      const cm = parseNumber(heightCmInput);
      if (cm !== null && cm > 0) {
        const fi = cmToFeetInches(cm);
        setFeetInput(String(fi.feet));
        setInchesInput(String(fi.inches));
      }
    } else {
      const lb = parseNumber(weightInput);
      if (lb !== null && lb > 0) setWeightInput(String(roundTo(lbToKg(lb), 1)));
      const ft = parseNumber(feetInput);
      const inch = parseNumber(inchesInput);
      if (ft !== null && inch !== null && ft >= 0 && inch >= 0) {
        setHeightCmInput(String(roundTo(feetInchesToCm(ft, inch), 1)));
      }
    }
    setUnit(next);
  };

  const age = parseNumber(ageInput);
  const weightVal = parseNumber(weightInput);
  const cmVal = parseNumber(heightCmInput);
  const ftVal = parseNumber(feetInput);
  const inVal = parseNumber(inchesInput);

  const weightKg =
    weightVal === null ? null : unit === 'metric' ? weightVal : lbToKg(weightVal);
  const heightCm =
    unit === 'metric'
      ? cmVal
      : ftVal !== null && inVal !== null
        ? feetInchesToCm(ftVal, inVal)
        : null;

  const ageError =
    age !== null && (age < 15 || age > 100)
      ? 'Age must be between 15 and 100'
      : null;
  const weightError =
    weightKg !== null && (weightKg < 2 || weightKg > 650)
      ? unit === 'metric'
        ? 'Weight must be between 2 kg and 650 kg'
        : 'Weight must be between 4.4 lb and 1433 lb'
      : null;
  const heightCmError =
    unit === 'metric' && cmVal !== null && (cmVal < 50 || cmVal > 272)
      ? 'Height must be between 50 cm and 272 cm'
      : null;
  const feetError =
    unit === 'imperial' && ftVal !== null && (ftVal < 1 || ftVal > 8)
      ? 'Feet must be between 1 and 8'
      : null;
  const inchesError =
    unit === 'imperial' && inVal !== null && (inVal < 0 || inVal >= 12)
      ? 'Inches must be from 0 to 11.9'
      : null;

  const { result, calcError } = useMemo(() => {
    if (
      age === null ||
      weightKg === null ||
      heightCm === null ||
      ageError ||
      weightError ||
      heightCmError ||
      feetError ||
      inchesError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateCalories(sex, age, weightKg, heightCm, activity),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [
    sex,
    age,
    weightKg,
    heightCm,
    activity,
    ageError,
    weightError,
    heightCmError,
    feetError,
    inchesError,
  ]);

  return (
    <CalculatorShell
      inputs={
        <>
          <SegmentedToggle
            label="Units"
            value={unit}
            onChange={handleUnitChange}
            options={[
              { value: 'metric', label: 'Metric' },
              { value: 'imperial', label: 'Imperial' },
            ]}
          />
          <SegmentedToggle
            label="Sex"
            value={sex}
            onChange={setSex}
            options={[
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
            ]}
          />
          <NumberField
            label="Age"
            value={ageInput}
            onChange={(raw) => setAgeInput(raw)}
            suffix="years"
            error={ageError}
          />
          <NumberField
            label="Weight"
            value={weightInput}
            onChange={(raw) => setWeightInput(raw)}
            suffix={unit === 'metric' ? 'kg' : 'lb'}
            error={weightError}
          />
          {unit === 'metric' ? (
            <NumberField
              label="Height"
              value={heightCmInput}
              onChange={(raw) => setHeightCmInput(raw)}
              suffix="cm"
              error={heightCmError}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Height (feet)"
                value={feetInput}
                onChange={(raw) => setFeetInput(raw)}
                suffix="ft"
                error={feetError}
              />
              <NumberField
                label="Height (inches)"
                value={inchesInput}
                onChange={(raw) => setInchesInput(raw)}
                suffix="in"
                error={inchesError}
              />
            </div>
          )}
          <SelectField
            label="Activity level"
            value={activity}
            onChange={(val) => setActivity(val as ActivityLevelId)}
            options={ACTIVITY_OPTIONS}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Maintenance calories (TDEE)"
          mainValue={result ? `${formatNumber(result.tdee, 0)} kcal/day` : ''}
          mainCopyText={result ? String(result.tdee) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Basal Metabolic Rate (BMR)',
                    value: `${formatNumber(result.bmr, 0)} kcal/day`,
                    copyText: String(result.bmr),
                  },
                ]
              : []
          }
        >
          {result && (
            <div className="overflow-x-auto rounded-lg border border-sky-200 bg-white">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">
                      Goal
                    </th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">
                      Pace
                    </th>
                    <th className="px-3 py-2 text-right font-semibold text-slate-700">
                      Calories / day
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.targets.map((row) => (
                    <tr key={row.id}>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        <div>{row.label}</div>
                        {row.belowSafeMinimum && (
                          <p className="mt-0.5 text-xs font-normal text-amber-800">
                            Below the usual safe minimum. Talk to a doctor before going this low.
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                        {row.pace}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatNumber(row.calories, 0)} kcal
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ResultPanel>
      }
    />
  );
}

export default withToolErrorBoundary(CalorieCalculator);
