import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  type AreaShape,
  type AreaShapeInput,
  calculateSquareFootage,
  type LengthUnit,
} from '../../../lib/everyday/square-footage-calculator';
import { formatNumber, parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';
import SelectField from '../../ui/SelectField';

interface ShapeRowState {
  id: number;
  shape: AreaShape;
  unit: LengthUnit;
  primary: string;
  secondary: string;
}

const SHAPE_OPTIONS = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'circle', label: 'Circle' },
  { value: 'triangle', label: 'Triangle' },
];

function SquareFootageCalculator() {
  const [rows, setRows] = useState<ShapeRowState[]>([
    { id: 1, shape: 'rectangle', unit: 'ft', primary: '12', secondary: '10' },
  ]);
  const [nextId, setNextId] = useState(2);

  const updateRow = (id: number, patch: Partial<ShapeRowState>) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const addRow = () => {
    if (rows.length >= 10) return;
    const lastUnit = rows[rows.length - 1]?.unit ?? 'ft';
    setRows((prev) => [
      ...prev,
      {
        id: nextId,
        shape: 'rectangle',
        unit: lastUnit,
        primary: '10',
        secondary: '10',
      },
    ]);
    setNextId((n) => n + 1);
  };

  const removeRow = (id: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const { result, calcError } = useMemo(() => {
    const parsedInputs: AreaShapeInput[] = [];
    for (const row of rows) {
      const p = parseNumber(row.primary);
      if (p === null || p <= 0) {
        return { result: null, calcError: null };
      }
      if (row.shape !== 'circle') {
        const s = parseNumber(row.secondary);
        if (s === null || s <= 0) {
          return { result: null, calcError: null };
        }
        parsedInputs.push({
          shape: row.shape,
          unit: row.unit,
          primary: p,
          secondary: s,
        });
      } else {
        parsedInputs.push({
          shape: row.shape,
          unit: row.unit,
          primary: p,
        });
      }
    }

    try {
      return { result: calculateSquareFootage(parsedInputs), calcError: null };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to calculate result.',
      };
    }
  }, [rows]);

  return (
    <CalculatorShell
      inputs={
        <div className="space-y-4">
          {rows.map((row, idx) => {
            const pVal = parseNumber(row.primary);
            const sVal = parseNumber(row.secondary);
            const pError =
              pVal !== null && pVal <= 0 ? 'Must be greater than 0' : null;
            const sError =
              row.shape !== 'circle' && sVal !== null && sVal <= 0
                ? 'Must be greater than 0'
                : null;
            const primaryLabel =
              row.shape === 'circle'
                ? 'Radius'
                : row.shape === 'triangle'
                  ? 'Base'
                  : 'Length';
            const secondaryLabel =
              row.shape === 'triangle' ? 'Height' : 'Width';

            return (
              <div
                key={row.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Area {idx + 1}
                  </span>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="text-xs font-medium text-red-600 hover:underline focus-visible:outline-2 focus-visible:outline-sky-600 rounded"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <SelectField
                  label="Shape"
                  value={row.shape}
                  onChange={(val) =>
                    updateRow(row.id, { shape: val as AreaShape })
                  }
                  options={SHAPE_OPTIONS}
                />
                <SegmentedToggle
                  label="Unit"
                  value={row.unit}
                  onChange={(unit) => updateRow(row.id, { unit })}
                  options={[
                    { value: 'ft', label: 'Feet (ft)' },
                    { value: 'm', label: 'Metres (m)' },
                  ]}
                />
                <div
                  className={
                    row.shape === 'circle'
                      ? ''
                      : 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                  }
                >
                  <NumberField
                    label={primaryLabel}
                    value={row.primary}
                    onChange={(raw) => updateRow(row.id, { primary: raw })}
                    suffix={row.unit}
                    error={pError}
                  />
                  {row.shape !== 'circle' && (
                    <NumberField
                      label={secondaryLabel}
                      value={row.secondary}
                      onChange={(raw) => updateRow(row.id, { secondary: raw })}
                      suffix={row.unit}
                      error={sError}
                    />
                  )}
                </div>
              </div>
            );
          })}

          {rows.length < 10 && (
            <button
              type="button"
              onClick={addRow}
              className="w-full rounded-lg border border-dashed border-sky-400 bg-sky-50/50 px-3 py-2 text-sm font-medium text-sky-700 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              + Add another area ({rows.length}/10)
            </button>
          )}
        </div>
      }
      results={
        <ResultPanel
          invalid={!result}
          invalidMessage={calcError ?? 'Enter valid values to see the result'}
          mainLabel="Total area (sq ft)"
          mainValue={result ? `${formatNumber(result.totalSqFt, 2)} sq ft` : ''}
          mainCopyText={result ? result.totalSqFt.toFixed(2) : ''}
          secondary={
            result
              ? [
                  {
                    label: 'Total area (sq m)',
                    value: `${formatNumber(result.totalSqM, 2)} sq m`,
                    copyText: result.totalSqM.toFixed(2),
                  },
                  ...result.rows.map((r, i) => ({
                    label: `Area ${i + 1}`,
                    value: `${formatNumber(r.sqFt, 2)} sq ft (${formatNumber(
                      r.sqM,
                      2
                    )} sq m)`,
                  })),
                ]
              : []
          }
        />
      }
    />
  );
}

export default withToolErrorBoundary(SquareFootageCalculator);
