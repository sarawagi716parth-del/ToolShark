import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  calculateTiles,
  type TileUnit,
} from '../../../lib/everyday/tile-calculator';
import { formatNumber, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';

function TileCalculator() {
  const [unit, setUnit] = useState<TileUnit>('metric');
  const [floorLengthInput, setFloorLengthInput] = useState('4');
  const [floorWidthInput, setFloorWidthInput] = useState('5');
  const [tileLengthInput, setTileLengthInput] = useState('60');
  const [tileWidthInput, setTileWidthInput] = useState('60');
  const [wastageInput, setWastageInput] = useState('10');
  const [perBoxInput, setPerBoxInput] = useState('');

  const floorLength = parseNumber(floorLengthInput);
  const floorWidth = parseNumber(floorWidthInput);
  const tileLength = parseNumber(tileLengthInput);
  const tileWidth = parseNumber(tileWidthInput);
  const wastage = parseNumber(wastageInput);
  const perBoxTrimmed = perBoxInput.trim();
  const perBoxVal = perBoxTrimmed ? parseNumber(perBoxInput) : null;

  const floorLengthError =
    floorLength !== null && floorLength <= 0
      ? 'Floor length must be greater than 0'
      : null;
  const floorWidthError =
    floorWidth !== null && floorWidth <= 0
      ? 'Floor width must be greater than 0'
      : null;
  const tileLengthError =
    tileLength !== null && tileLength <= 0
      ? 'Tile length must be greater than 0'
      : null;
  const tileWidthError =
    tileWidth !== null && tileWidth <= 0
      ? 'Tile width must be greater than 0'
      : null;
  const wastageError =
    wastage !== null && (wastage < 0 || wastage > 100)
      ? 'Wastage must be between 0% and 100%'
      : null;
  const perBoxError =
    perBoxTrimmed !== ''
      ? perBoxVal === null
        ? 'Enter a valid number'
        : !Number.isInteger(perBoxVal) || perBoxVal < 1
          ? 'Tiles per box must be at least 1'
          : null
      : null;

  const { result, calcError } = useMemo(() => {
    if (
      floorLength === null ||
      floorWidth === null ||
      tileLength === null ||
      tileWidth === null ||
      wastage === null ||
      floorLengthError ||
      floorWidthError ||
      tileLengthError ||
      tileWidthError ||
      wastageError ||
      perBoxError
    ) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: calculateTiles({
          unit,
          floorLength,
          floorWidth,
          tileLength,
          tileWidth,
          wastagePct: wastage,
          tilesPerBox: perBoxTrimmed ? (perBoxVal ?? undefined) : undefined,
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
    floorLength,
    floorWidth,
    tileLength,
    tileWidth,
    wastage,
    perBoxTrimmed,
    perBoxVal,
    floorLengthError,
    floorWidthError,
    tileLengthError,
    tileWidthError,
    wastageError,
    perBoxError,
  ]);

  const floorUnit = unit === 'metric' ? 'm' : 'ft';
  const tileUnit = unit === 'metric' ? 'cm' : 'in';
  const areaUnit = unit === 'metric' ? 'm²' : 'sq ft';

  return (
    <CalculatorShell
      inputs={
        <>
          <SegmentedToggle
            label="Units"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'metric', label: 'Metric (m, cm)' },
              { value: 'imperial', label: 'Imperial (ft, in)' },
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Floor length"
              value={floorLengthInput}
              onChange={(raw) => setFloorLengthInput(raw)}
              suffix={floorUnit}
              error={floorLengthError}
            />
            <NumberField
              label="Floor width"
              value={floorWidthInput}
              onChange={(raw) => setFloorWidthInput(raw)}
              suffix={floorUnit}
              error={floorWidthError}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Tile length"
              value={tileLengthInput}
              onChange={(raw) => setTileLengthInput(raw)}
              suffix={tileUnit}
              error={tileLengthError}
            />
            <NumberField
              label="Tile width"
              value={tileWidthInput}
              onChange={(raw) => setTileWidthInput(raw)}
              suffix={tileUnit}
              error={tileWidthError}
            />
          </div>
          <NumberField
            label="Wastage allowance"
            value={wastageInput}
            onChange={(raw) => setWastageInput(raw)}
            suffix="%"
            helpText="Typically 10% for cuts and breakage"
            error={wastageError}
          />
          <NumberField
            label="Tiles per box (optional)"
            value={perBoxInput}
            onChange={(raw) => setPerBoxInput(raw)}
            requiredMessage=""
            error={perBoxError}
          />
        </>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Tiles needed (with wastage)"
          mainValue={
            result ? `${formatNumber(result.tilesNeeded, 0)} tiles` : ''
          }
          mainCopyText={result ? String(result.tilesNeeded) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Floor area',
                    value: `${formatNumber(result.floorArea, 2)} ${areaUnit}`,
                    copyText: result.floorArea.toFixed(2),
                  },
                  {
                    label: 'Tiles without wastage',
                    value: `${formatNumber(result.tilesWithoutWastage, 2)} tiles`,
                    copyText: result.tilesWithoutWastage.toFixed(2),
                  },
                  ...(result.boxesNeeded !== null
                    ? [
                        {
                          label: 'Boxes needed',
                          value: `${formatNumber(result.boxesNeeded, 0)} boxes`,
                          copyText: String(result.boxesNeeded),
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

export default withToolErrorBoundary(TileCalculator);
