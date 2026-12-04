import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculatePaint,
  type PaintUnit,
} from '../../../lib/everyday/paint-calculator';
import { formatNumber, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';

function PaintCalculator() {
  const [unit, setUnit] = useState<PaintUnit>('metric');
  const [lengthInput, setLengthInput] = useState('4');
  const [widthInput, setWidthInput] = useState('5');
  const [heightInput, setHeightInput] = useState('2.7');
  const [doorsInput, setDoorsInput] = useState('1');
  const [windowsInput, setWindowsInput] = useState('1');
  const [coatsInput, setCoatsInput] = useState('2');
  const [coverageInput, setCoverageInput] = useState('10');

  const handleUnitChange = (next: PaintUnit) => {
    if (next === unit) return;
    setUnit(next);
    if (next === 'imperial') {
      if (coverageInput.trim() === '10') setCoverageInput('350');
    } else {
      if (coverageInput.trim() === '350') setCoverageInput('10');
    }
  };

  const length = parseNumber(lengthInput);
  const width = parseNumber(widthInput);
  const height = parseNumber(heightInput);
  const doors = parseNumber(doorsInput);
  const windows = parseNumber(windowsInput);
  const coats = parseNumber(coatsInput);
  const coverage = parseNumber(coverageInput);

  const lengthError =
    length !== null && length <= 0 ? 'Length must be greater than 0' : null;
  const widthError =
    width !== null && width <= 0 ? 'Width must be greater than 0' : null;
  const heightError =
    height !== null && height <= 0 ? 'Height must be greater than 0' : null;
  const doorsError =
    doors !== null && (!Number.isInteger(doors) || doors < 0)
      ? 'Doors must be 0 or a positive whole number'
      : null;
  const windowsError =
    windows !== null && (!Number.isInteger(windows) || windows < 0)
      ? 'Windows must be 0 or a positive whole number'
      : null;
  const coatsError =
    coats !== null && (!Number.isInteger(coats) || coats < 1)
      ? 'Coats must be at least 1'
      : null;
  const coverageError =
    coverage !== null && coverage <= 0 ? 'Coverage must be greater than 0' : null;

  const { result, calcError } = useMemo(() => {
    if (
      length === null ||
      width === null ||
      height === null ||
      doors === null ||
      windows === null ||
      coats === null ||
      coverage === null ||
      lengthError ||
      widthError ||
      heightError ||
      doorsError ||
      windowsError ||
      coatsError ||
      coverageError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculatePaint({
          unit,
          length,
          width,
          height,
          doors,
          windows,
          coats,
          coverage,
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
    unit,
    length,
    width,
    height,
    doors,
    windows,
    coats,
    coverage,
    lengthError,
    widthError,
    heightError,
    doorsError,
    windowsError,
    coatsError,
    coverageError,
  ]);

  const lenUnit = unit === 'metric' ? 'm' : 'ft';
  const areaUnit = unit === 'metric' ? 'm²' : 'sq ft';
  const volUnit = unit === 'metric' ? 'L' : 'gal';

  return (
    <CalculatorShell
      inputs={
        <>
          <SegmentedToggle
            label="Units"
            value={unit}
            onChange={handleUnitChange}
            options={[
              { value: 'metric', label: 'Metric (m, L)' },
              { value: 'imperial', label: 'Imperial (ft, US gal)' },
            ]}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <NumberField
              label="Room length"
              value={lengthInput}
              onChange={(raw) => setLengthInput(raw)}
              suffix={lenUnit}
              error={lengthError}
            />
            <NumberField
              label="Room width"
              value={widthInput}
              onChange={(raw) => setWidthInput(raw)}
              suffix={lenUnit}
              error={widthError}
            />
          </div>
          <NumberField
            label="Wall height"
            value={heightInput}
            onChange={(raw) => setHeightInput(raw)}
            suffix={lenUnit}
            error={heightError}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Doors"
              value={doorsInput}
              onChange={(raw) => setDoorsInput(raw)}
              helpText={unit === 'metric' ? '1.9 m² each' : '21 sq ft each'}
              error={doorsError}
            />
            <NumberField
              label="Windows"
              value={windowsInput}
              onChange={(raw) => setWindowsInput(raw)}
              helpText={unit === 'metric' ? '1.5 m² each' : '15 sq ft each'}
              error={windowsError}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <NumberField
              label="Number of coats"
              value={coatsInput}
              onChange={(raw) => setCoatsInput(raw)}
              error={coatsError}
            />
            <NumberField
              label="Paint coverage"
              value={coverageInput}
              onChange={(raw) => setCoverageInput(raw)}
              suffix={`${areaUnit}/${volUnit}`}
              error={coverageError}
            />
          </div>
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Paint needed"
          mainValue={
            result ? `${formatNumber(result.paintNeeded, 2)} ${volUnit}` : ''
          }
          mainCopyText={result ? result.paintNeeded.toFixed(2) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Amount to buy (rounded up)',
                    value: `${formatNumber(result.buyAmount, 0)} ${volUnit}`,
                    copyText: String(result.buyAmount),
                  },
                  {
                    label: 'Paintable wall area',
                    value: `${formatNumber(result.wallArea, 2)} ${areaUnit}`,
                    copyText: result.wallArea.toFixed(2),
                  },
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(PaintCalculator);
