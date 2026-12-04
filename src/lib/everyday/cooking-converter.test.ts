import { describe, expect, it } from 'vitest';
import { convertCookingAmount } from './cooking-converter';

describe('cooking-converter', () => {
  it('matches King Arthur ingredient weights across US/metric cups, tbsp, g, ml, and oz', () => {
    const usFlour = convertCookingAmount(1, 'cups', 'all-purpose-flour', 'us');
    expect(usFlour.grams).toBe(120);

    const metricFlour = convertCookingAmount(
      1,
      'cups',
      'all-purpose-flour',
      'metric'
    );
    expect(metricFlour.grams).toBe(126.8);

    const butterTbsp = convertCookingAmount(2, 'tbsp', 'butter', 'us');
    expect(butterTbsp.grams).toBe(28.3);

    const sugarFromGrams = convertCookingAmount(
      100,
      'g',
      'granulated-sugar',
      'us'
    );
    expect(sugarFromGrams.cups).toBe(0.51);
    expect(sugarFromGrams.friendlyCupFraction).toBe('½ cup');

    const waterCup = convertCookingAmount(1, 'cups', 'water', 'us');
    expect(waterCup.millilitres).toBe(236.6);
    expect(waterCup.grams).toBe(236.6);

    const honeyCup = convertCookingAmount(1, 'cups', 'honey', 'us');
    expect(honeyCup.ounces).toBe(11.9);
  });

  it('handles zero and rejects negative or unknown ingredients', () => {
    expect(convertCookingAmount(0, 'cups', 'butter', 'us').grams).toBe(0);
    expect(() => convertCookingAmount(-1, 'cups', 'butter', 'us')).toThrow();
    expect(() => convertCookingAmount(1, 'cups', 'unknown', 'us')).toThrow();
  });
});
