import { useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  COOKING_INGREDIENTS,
  convertCookingAmount,
  type CookingUnit,
  type CupStandard,
} from '../../../lib/everyday/cooking-converter';
import { downloadText } from '../../../lib/shared/download';
import { parseNumber } from '../../../lib/shared/number';
import CalculatorShell from '../../ui/CalculatorShell';
import NumberField from '../../ui/NumberField';
import ResultPanel from '../../ui/ResultPanel';
import SegmentedToggle from '../../ui/SegmentedToggle';
import SelectField from '../../ui/SelectField';

const UNIT_OPTIONS: Array<{ value: CookingUnit; label: string }> = [
  { value: 'cups', label: 'Cups' },
  { value: 'tbsp', label: 'Tablespoons (tbsp)' },
  { value: 'tsp', label: 'Teaspoons (tsp)' },
  { value: 'ml', label: 'Millilitres (mL)' },
  { value: 'g', label: 'Grams (g)' },
  { value: 'oz', label: 'Ounces (oz)' },
];

function CookingConverter() {
  const [amountInput, setAmountInput] = useState('1');
  const [unit, setUnit] = useState<CookingUnit>('cups');
  const [ingredientId, setIngredientId] = useState('all-purpose-flour');
  const [cupStandard, setCupStandard] = useState<CupStandard>('us');

  const amount = parseNumber(amountInput);
  const amountError =
    amount !== null && amount < 0 ? 'Amount cannot be negative' : null;

  const { result, calcError } = useMemo(() => {
    if (amount === null || amountError) {
      return { result: null, calcError: null };
    }
    try {
      return {
        result: convertCookingAmount(amount, unit, ingredientId, cupStandard),
        calcError: null,
      };
    } catch (err) {
      return {
        result: null,
        calcError: err instanceof Error ? err.message : 'Unable to convert.',
      };
    }
  }, [amount, amountError, unit, ingredientId, cupStandard]);

  const ingredientName =
    COOKING_INGREDIENTS.find((i) => i.id === ingredientId)?.name ?? ingredientId;

  const cupsDisplay = result
    ? `${result.cups} ${result.cups === 1 ? 'cup' : 'cups'}${
        result.friendlyCupFraction ? ` (≈ ${result.friendlyCupFraction})` : ''
      }`
    : '';

  const downloadSummary = result
    ? [
        `Ingredient: ${ingredientName}`,
        `Input: ${amount} ${unit} (${cupStandard === 'metric' ? 'Metric 250 mL cup' : 'US 236.588 mL cup'})`,
        `Grams: ${result.grams} g`,
        `Ounces: ${result.ounces} oz`,
        `Millilitres: ${result.millilitres} mL`,
        `Cups: ${cupsDisplay}`,
        `Tablespoons: ${result.tablespoons} tbsp`,
        `Teaspoons: ${result.teaspoons} tsp`,
      ].join('\n')
    : '';

  return (
    <div className="space-y-6">
      <CalculatorShell
        inputs={
          <>
            <SelectField
              label="Ingredient"
              value={ingredientId}
              onChange={setIngredientId}
              options={COOKING_INGREDIENTS.map((item) => ({
                value: item.id,
                label: item.name,
              }))}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <NumberField
                label="Amount"
                value={amountInput}
                onChange={(raw) => setAmountInput(raw)}
                error={amountError}
              />
              <SelectField
                label="From unit"
                value={unit}
                onChange={(v) => setUnit(v as CookingUnit)}
                options={UNIT_OPTIONS}
              />
            </div>
            <SegmentedToggle<CupStandard>
              label="Cup size"
              value={cupStandard}
              onChange={setCupStandard}
              options={[
                { value: 'us', label: 'US cup (236.588 mL)' },
                { value: 'metric', label: 'Metric cup (250 mL)' },
              ]}
            />
          </>
        }
        results={
          <ResultPanel
            invalid={!result}
            invalidMessage={calcError ?? 'Enter a valid amount to convert'}
            mainLabel="Weight in grams"
            mainValue={result ? `${result.grams} g` : ''}
            mainCopyText={result ? `${result.grams} g` : ''}
            note={
              result?.friendlyCupFraction
                ? `Friendly cup equivalent: ≈ ${result.friendlyCupFraction}`
                : null
            }
            secondary={
              result
                ? [
                    { label: 'Ounces', value: `${result.ounces} oz` },
                    { label: 'Millilitres', value: `${result.millilitres} mL` },
                    { label: 'Cups', value: cupsDisplay },
                    { label: 'Tablespoons', value: `${result.tablespoons} tbsp` },
                    { label: 'Teaspoons', value: `${result.teaspoons} tsp` },
                  ]
                : []
            }
          >
            {result && (
              <button
                type="button"
                onClick={() =>
                  downloadText(downloadSummary, 'toolshark-cooking-conversion.txt')
                }
                className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                Download conversion
              </button>
            )}
          </ResultPanel>
        }
      />

      <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        Weights are typical values from the King Arthur Baking ingredient weight chart. Real weights vary with how you fill the cup; for baking, weighing is more accurate.
      </p>
    </div>
  );
}

export default withToolErrorBoundary(CookingConverter);
