import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { calculateBodyFat } from '../../../lib/health/body-fat-calculator';
import { type BiologicalSex } from '../../../lib/health/bmr-calculator';
import { formatNumber, parseNumber, roundTo } from '../../../lib/shared/number';
import {
  CM_PER_IN,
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

function BodyFatCalculator() {
  const [unit, setUnit] = useState<UnitSystem>('metric');
  const [sex, setSex] = useState<BiologicalSex>('male');
  const [heightCmInput, setHeightCmInput] = useState('178');
  const [feetInput, setFeetInput] = useState('5');
  const [inchesInput, setInchesInput] = useState('10.1');
  const [neckInput, setNeckInput] = useState('38');
  const [waistInput, setWaistInput] = useState('85');
  const [hipInput, setHipInput] = useState('95');
  const [weightInput, setWeightInput] = useState('');

  const handleUnitChange = (next: UnitSystem) => {
    if (next === unit) return;
    if (next === 'imperial') {
      const cm = parseNumber(heightCmInput);
      if (cm !== null && cm > 0) {
        const fi = cmToFeetInches(cm);
        setFeetInput(String(fi.feet));
        setInchesInput(String(fi.inches));
      }
      const n = parseNumber(neckInput);
      if (n !== null && n > 0) setNeckInput(String(roundTo(n / CM_PER_IN, 1)));
      const w = parseNumber(waistInput);
      if (w !== null && w > 0) setWaistInput(String(roundTo(w / CM_PER_IN, 1)));
      const h = parseNumber(hipInput);
      if (h !== null && h > 0) setHipInput(String(roundTo(h / CM_PER_IN, 1)));
      const wt = parseNumber(weightInput);
      if (wt !== null && wt > 0) setWeightInput(String(roundTo(kgToLb(wt), 1)));
    } else {
      const ft = parseNumber(feetInput);
      const inch = parseNumber(inchesInput);
      if (ft !== null && inch !== null && ft >= 0 && inch >= 0) {
        setHeightCmInput(String(roundTo(feetInchesToCm(ft, inch), 1)));
      }
      const n = parseNumber(neckInput);
      if (n !== null && n > 0) setNeckInput(String(roundTo(n * CM_PER_IN, 1)));
      const w = parseNumber(waistInput);
      if (w !== null && w > 0) setWaistInput(String(roundTo(w * CM_PER_IN, 1)));
      const h = parseNumber(hipInput);
      if (h !== null && h > 0) setHipInput(String(roundTo(h * CM_PER_IN, 1)));
      const wt = parseNumber(weightInput);
      if (wt !== null && wt > 0) setWeightInput(String(roundTo(lbToKg(wt), 1)));
    }
    setUnit(next);
  };

  const cmVal = parseNumber(heightCmInput);
  const ftVal = parseNumber(feetInput);
  const inVal = parseNumber(inchesInput);
  const neckVal = parseNumber(neckInput);
  const waistVal = parseNumber(waistInput);
  const hipVal = parseNumber(hipInput);
  const weightTrimmed = weightInput.trim();
  const weightVal = weightTrimmed ? parseNumber(weightInput) : null;

  const toCm = (val: number | null) =>
    val === null ? null : unit === 'metric' ? val : val * CM_PER_IN;

  const heightCm =
    unit === 'metric'
      ? cmVal
      : ftVal !== null && inVal !== null
        ? feetInchesToCm(ftVal, inVal)
        : null;
  const neckCm = toCm(neckVal);
  const waistCm = toCm(waistVal);
  const hipCm = sex === 'female' ? toCm(hipVal) : undefined;
  const weightKg =
    weightTrimmed === ''
      ? undefined
      : weightVal === null
        ? Number.NaN
        : unit === 'metric'
          ? weightVal
          : lbToKg(weightVal);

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
  const neckError =
    neckCm !== null && neckCm <= 0 ? 'Neck must be greater than 0' : null;
  const waistError =
    waistCm !== null && waistCm <= 0 ? 'Waist must be greater than 0' : null;
  const hipError =
    sex === 'female' && hipCm !== undefined && hipCm !== null && hipCm <= 0
      ? 'Hip must be greater than 0'
      : null;
  const weightError =
    weightTrimmed !== ''
      ? weightVal === null
        ? 'Enter a valid number'
        : weightKg !== undefined && (weightKg < 2 || weightKg > 650)
          ? unit === 'metric'
            ? 'Weight must be between 2 kg and 650 kg'
            : 'Weight must be between 4.4 lb and 1433 lb'
          : null
      : null;

  const { result, calcError } = useMemo(() => {
    if (
      heightCm === null ||
      neckCm === null ||
      waistCm === null ||
      (sex === 'female' && (hipCm === null || hipCm === undefined)) ||
      heightCmError ||
      feetError ||
      inchesError ||
      neckError ||
      waistError ||
      hipError ||
      weightError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateBodyFat({
          sex,
          heightCm,
          neckCm,
          waistCm,
          hipCm: sex === 'female' ? (hipCm ?? undefined) : undefined,
          weightKg: Number.isFinite(weightKg) ? weightKg : undefined,
        }),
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
    heightCm,
    neckCm,
    waistCm,
    hipCm,
    weightKg,
    heightCmError,
    feetError,
    inchesError,
    neckError,
    waistError,
    hipError,
    weightError,
  ]);

  const lenSuffix = unit === 'metric' ? 'cm' : 'in';

  return (
    <CalculatorShell
      inputs={
        <>
          <SegmentedToggle
            label="Units"
            value={unit}
            onChange={handleUnitChange}
            options={[
              { value: 'metric', label: 'Metric (cm, kg)' },
              { value: 'imperial', label: 'Imperial (in, lb)' },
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
          <NumberField
            label="Neck circumference"
            value={neckInput}
            onChange={(raw) => setNeckInput(raw)}
            suffix={lenSuffix}
            error={neckError}
          />
          <NumberField
            label="Waist circumference"
            value={waistInput}
            onChange={(raw) => setWaistInput(raw)}
            suffix={lenSuffix}
            error={waistError}
          />
          {sex === 'female' && (
            <NumberField
              label="Hip circumference"
              value={hipInput}
              onChange={(raw) => setHipInput(raw)}
              suffix={lenSuffix}
              error={hipError}
            />
          )}
          <NumberField
            label="Weight (optional, for fat & lean mass)"
            value={weightInput}
            onChange={(raw) => setWeightInput(raw)}
            suffix={unit === 'metric' ? 'kg' : 'lb'}
            requiredMessage=""
            error={weightError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Estimated body fat"
          mainValue={result ? `${formatNumber(result.bodyFatPct, 1)}%` : ''}
          mainCopyText={result ? result.bodyFatPct.toFixed(1) : ''}
          note={result ? `Category (ACE): ${result.category}` : null}
          secondary={
            result
              ? [
                  {
                    label: 'ACE category',
                    value: result.category,
                  },
                  ...(result.fatMassKg !== null && result.leanMassKg !== null
                    ? [
                        {
                          label: 'Fat mass',
                          value:
                            unit === 'metric'
                              ? `${formatNumber(result.fatMassKg, 1)} kg`
                              : `${formatNumber(result.fatMassLb ?? 0, 1)} lb`,
                        },
                        {
                          label: 'Lean body mass',
                          value:
                            unit === 'metric'
                              ? `${formatNumber(result.leanMassKg, 1)} kg`
                              : `${formatNumber(result.leanMassLb ?? 0, 1)} lb`,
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

export default withToolErrorBoundary(BodyFatCalculator);
