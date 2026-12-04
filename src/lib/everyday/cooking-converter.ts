import { roundTo } from '../shared/number';

export type CupStandard = 'us' | 'metric';
export type CookingUnit = 'cups' | 'tbsp' | 'tsp' | 'ml' | 'g' | 'oz';

export const US_CUP_ML = 236.588;
export const METRIC_CUP_ML = 250;
export const GRAMS_PER_OUNCE = 28.3495;

export interface CookingIngredient {
  id: string;
  name: string;
  gramsPerUsCup: number;
}

export const COOKING_INGREDIENTS: CookingIngredient[] = [
  { id: 'all-purpose-flour', name: 'All-purpose flour (maida)', gramsPerUsCup: 120 },
  { id: 'chickpea-flour', name: 'Chickpea flour (besan)', gramsPerUsCup: 85 },
  { id: 'granulated-sugar', name: 'Granulated sugar', gramsPerUsCup: 198 },
  { id: 'brown-sugar', name: 'Brown sugar (packed)', gramsPerUsCup: 213 },
  { id: 'powdered-sugar', name: 'Powdered sugar', gramsPerUsCup: 113 },
  { id: 'butter', name: 'Butter', gramsPerUsCup: 226 },
  { id: 'milk', name: 'Milk', gramsPerUsCup: 227 },
  { id: 'water', name: 'Water', gramsPerUsCup: 236.6 },
  { id: 'vegetable-oil', name: 'Vegetable oil', gramsPerUsCup: 198 },
  { id: 'honey', name: 'Honey', gramsPerUsCup: 336 },
  { id: 'rolled-oats', name: 'Rolled oats', gramsPerUsCup: 89 },
  { id: 'cocoa-powder', name: 'Cocoa powder (unsweetened)', gramsPerUsCup: 84 },
  { id: 'rice', name: 'Rice (long grain, uncooked)', gramsPerUsCup: 198 },
  { id: 'cornstarch', name: 'Cornstarch', gramsPerUsCup: 112 },
];

export interface CookingConversionResult {
  grams: number;
  ounces: number;
  millilitres: number;
  cups: number;
  tablespoons: number;
  teaspoons: number;
  friendlyCupFraction: string | null;
}

const FRACTIONS: Array<{ value: number; glyph: string }> = [
  { value: 0.25, glyph: '¼' },
  { value: 1 / 3, glyph: '⅓' },
  { value: 0.5, glyph: '½' },
  { value: 2 / 3, glyph: '⅔' },
  { value: 0.75, glyph: '¾' },
];

export function formatFriendlyCupFraction(cups: number): string | null {
  if (!Number.isFinite(cups) || cups <= 0) return null;

  const whole = Math.floor(cups);
  const rem = cups - whole;

  if (whole >= 1 && rem <= 0.02) {
    return `${whole} ${whole === 1 ? 'cup' : 'cups'}`;
  }
  if (1 - rem <= 0.02) {
    const roundedWhole = whole + 1;
    return `${roundedWhole} ${roundedWhole === 1 ? 'cup' : 'cups'}`;
  }

  for (const frac of FRACTIONS) {
    if (Math.abs(rem - frac.value) <= 0.02) {
      return whole > 0 ? `${whole} ${frac.glyph} cups` : `${frac.glyph} cup`;
    }
  }

  return null;
}

export function getCupMillilitres(standard: CupStandard): number {
  return standard === 'metric' ? METRIC_CUP_ML : US_CUP_ML;
}

export function convertCookingAmount(
  amount: number,
  fromUnit: CookingUnit,
  ingredientId: string,
  cupStandard: CupStandard = 'us'
): CookingConversionResult {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('Amount must be zero or greater.');
  }

  const ingredient = COOKING_INGREDIENTS.find((i) => i.id === ingredientId);
  if (!ingredient) {
    throw new Error(`Unknown ingredient: ${ingredientId}`);
  }

  const cupMl = getCupMillilitres(cupStandard);
  const gramsPerMl =
    ingredient.id === 'water' ? 1 : ingredient.gramsPerUsCup / US_CUP_ML;

  let ml: number;
  switch (fromUnit) {
    case 'cups':
      ml = amount * cupMl;
      break;
    case 'tbsp':
      ml = (amount / 16) * cupMl;
      break;
    case 'tsp':
      ml = (amount / 48) * cupMl;
      break;
    case 'ml':
      ml = amount;
      break;
    case 'g':
      ml = amount / gramsPerMl;
      break;
    case 'oz':
      ml = (amount * GRAMS_PER_OUNCE) / gramsPerMl;
      break;
  }

  const gramsExact = ml * gramsPerMl;
  const cupsExact = ml / cupMl;

  return {
    grams: roundTo(gramsExact, 1),
    ounces: roundTo(gramsExact / GRAMS_PER_OUNCE, 1),
    millilitres: roundTo(ml, 1),
    cups: roundTo(cupsExact, 2),
    tablespoons: roundTo(cupsExact * 16, 2),
    teaspoons: roundTo(cupsExact * 48, 2),
    friendlyCupFraction: formatFriendlyCupFraction(cupsExact),
  };
}
