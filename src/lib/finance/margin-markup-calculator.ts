import { roundTo } from '../shared/number';

export type MarginMarkupMode =
  | 'cost-price'
  | 'cost-margin'
  | 'cost-markup'
  | 'price-margin';

export interface MarginMarkupResult {
  cost: number;
  price: number;
  profit: number;
  marginPct: number;
  markupPct: number;
}

export function calculateMarginMarkup(
  mode: MarginMarkupMode,
  firstValue: number,
  secondValue: number
): MarginMarkupResult {
  if (!Number.isFinite(firstValue) || !Number.isFinite(secondValue)) {
    throw new Error('Inputs must be finite numbers.');
  }

  let cost: number;
  let price: number;

  switch (mode) {
    case 'cost-price': {
      if (firstValue <= 0 || secondValue <= 0) {
        throw new Error('Cost and selling price must be greater than 0.');
      }
      cost = firstValue;
      price = secondValue;
      break;
    }
    case 'cost-margin': {
      if (firstValue <= 0) {
        throw new Error('Cost must be greater than 0.');
      }
      if (secondValue >= 100) {
        throw new Error('Margin must be below 100%.');
      }
      cost = firstValue;
      price = cost / (1 - secondValue / 100);
      break;
    }
    case 'cost-markup': {
      if (firstValue <= 0) {
        throw new Error('Cost must be greater than 0.');
      }
      if (secondValue <= -100) {
        throw new Error('Markup must be greater than -100%.');
      }
      cost = firstValue;
      price = cost * (1 + secondValue / 100);
      break;
    }
    case 'price-margin': {
      if (firstValue <= 0) {
        throw new Error('Selling price must be greater than 0.');
      }
      if (secondValue >= 100) {
        throw new Error('Margin must be below 100%.');
      }
      price = firstValue;
      cost = price * (1 - secondValue / 100);
      break;
    }
  }

  const profit = price - cost;
  const marginPct = (profit / price) * 100;
  const markupPct = (profit / cost) * 100;

  return {
    cost: roundTo(cost, 2),
    price: roundTo(price, 2),
    profit: roundTo(profit, 2),
    marginPct: roundTo(marginPct, 2),
    markupPct: roundTo(markupPct, 2),
  };
}
