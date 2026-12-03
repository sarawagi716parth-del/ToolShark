import { describe, expect, it } from 'vitest';
import { calculateMarginMarkup } from './margin-markup-calculator';

describe('margin-markup-calculator', () => {
  it('solves all 4 modes accurately', () => {
    expect(calculateMarginMarkup('cost-price', 50, 80)).toEqual({
      cost: 50,
      price: 80,
      profit: 30,
      marginPct: 37.5,
      markupPct: 60,
    });

    expect(calculateMarginMarkup('cost-margin', 50, 37.5)).toEqual({
      cost: 50,
      price: 80,
      profit: 30,
      marginPct: 37.5,
      markupPct: 60,
    });

    expect(calculateMarginMarkup('cost-markup', 50, 60)).toEqual({
      cost: 50,
      price: 80,
      profit: 30,
      marginPct: 37.5,
      markupPct: 60,
    });

    expect(calculateMarginMarkup('price-margin', 80, 37.5)).toEqual({
      cost: 50,
      price: 80,
      profit: 30,
      marginPct: 37.5,
      markupPct: 60,
    });
  });

  it('rejects non-positive cost/price and margin >= 100%', () => {
    expect(() => calculateMarginMarkup('cost-price', 0, 80)).toThrow();
    expect(() => calculateMarginMarkup('cost-price', 50, 0)).toThrow();
    expect(() => calculateMarginMarkup('cost-price', -10, 80)).toThrow();
    expect(() => calculateMarginMarkup('cost-margin', 50, 100)).toThrow();
    expect(() => calculateMarginMarkup('price-margin', 80, 105)).toThrow();
    expect(() => calculateMarginMarkup('cost-markup', 50, -100)).toThrow();
  });
});
