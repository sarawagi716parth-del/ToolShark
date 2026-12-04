import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { calculateBmi } from '../../../lib/health/bmi-calculator';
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

type UnitSystem = 'metric' | 'imperial';

function BmiCalculator() {
  const [unit, setUnit] = useState<UnitSystem>('metric');
  const [weightInput, setWeightInput] = useState('70');
  const [heightCmInput, setHeightCmInput] = useState('175');
  const [feetInput, setFeetInput] = useState('5');
  const [inchesInput, setInchesInput] = useState('9');
  const [useAsianCutoffs, setUseAsianCutoffs] = useState(false);

  const handleUnitChange = (next: UnitSystem) => {
    if (next === unit) return;
    if (next === 'imperial') {
      const kg = parseNumber(weightInput);
      if (kg !== null && kg > 0) {
        setWeightInput(String(roundTo(kgToLb(kg), 1)));
      }
      const cm = parseNumber(heightCmInput);
      if (cm !== null && cm > 0) {
        const fi = cmToFeetInches(cm);
        setFeetInput(String(fi.feet));
        setInchesInput(String(fi.inches));
      }
    } else {
      const lb = parseNumber(weightInput);
      if (lb !== null && lb > 0) {
        setWeightInput(String(roundTo(lbToKg(lb), 1)));
      }
      const ft = parseNumber(feetInput);
      const inch = parseNumber(inchesInput);
      if (ft !== null && inch !== null && ft >= 0 && inch >= 0) {
        setHeightCmInput(String(roundTo(feetInchesToCm(ft, inch), 1)));
      }
    }
    setUnit(next);
  };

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
      weightKg === null ||
      heightCm === null ||
      weightError ||
      heightCmError ||
      feetError ||
      inchesError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateBmi(weightKg, heightCm, useAsianCutoffs),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [
    weightKg,
    heightCm,
    useAsianCutoffs,
    weightError,
    heightCmError,
    feetError,
    inchesError,
  ]);

  const healthyRangeText = result
    ? unit === 'metric'
      ? `${formatNumber(result.healthyMinKg, 1)} – ${formatNumber(
          result.healthyMaxKg,
          1
        )} kg`
      : `${formatNumber(result.healthyMinLb, 1)} – ${formatNumber(
          result.healthyMaxLb,
          1
        )} lb`
    : '';

  return (
    <CalculatorShell
      inputs={
        <>
          <SegmentedToggle
            label="Units"
            value={unit}
            onChange={handleUnitChange}
            options={[
              { value: 'metric', label: 'Metric (kg, cm)' },
              { value: 'imperial', label: 'Imperial (lb, ft/in)' },
            ]}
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
          <div className="pt-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={useAsianCutoffs}
                onChange={(e) => setUseAsianCutoffs(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Use Asian cut-offs</span>
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Many Asian health bodies use lower cut-offs (Normal 18.5–22.9, Overweight 23–24.9, Obese 25+).
            </p>
          </div>
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Body Mass Index (BMI)"
          mainValue={result ? formatNumber(result.bmi, 1) : ''}
          mainCopyText={result ? result.bmi.toFixed(1) : ''}
          note={result ? `Category: ${result.category}` : null}
          secondary={
            result
              ? [
                  {
                    label: 'Category',
                    value: result.category,
                  },
                  {
                    label: 'Healthy weight range',
                    value: healthyRangeText,
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(BmiCalculator);
