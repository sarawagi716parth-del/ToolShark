import { describe, expect, it } from 'vitest';
import {
  calculateStatistics,
  parseNumberList,
} from './standard-deviation-calculator';

describe('standard-deviation-calculator', () => {
  it('computes descriptive statistics for standard dataset', () => {
    const { values, ignoredTokens } = parseNumberList('2, 4, 4, 4, 5, 5, 7, 9');
    expect(ignoredTokens).toEqual([]);
    expect(values).toHaveLength(8);

    const stats = calculateStatistics(values);
    expect(stats.count).toBe(8);
    expect(stats.sum).toBe(40);
    expect(stats.mean).toBe(5);
    expect(stats.median).toBe(4.5);
    expect(stats.min).toBe(2);
    expect(stats.max).toBe(9);
    expect(stats.range).toBe(7);
    expect(stats.populationStdDev).toBe(2);
    expect(stats.populationVariance).toBe(4);
    expect(stats.sampleStdDev).toBe(2.1381);
    expect(stats.sampleVariance).toBe(4.5714);
  });

  it('ignores non-numeric tokens and returns null sample values when count < 2', () => {
    const parsed = parseNumberList('10\nabc  -5, foo');
    expect(parsed.values).toEqual([10, -5]);
    expect(parsed.ignoredTokens).toEqual(['abc', 'foo']);

    const single = calculateStatistics([42]);
    expect(single.count).toBe(1);
    expect(single.mean).toBe(42);
    expect(single.populationStdDev).toBe(0);
    expect(single.sampleStdDev).toBeNull();
    expect(single.sampleVariance).toBeNull();
  });

  it('treats commas, semicolons, spaces, tabs, and newlines as separators', () => {
    const parsed = parseNumberList('1, 2;3\n4\t5');
    expect(parsed.values).toEqual([1, 2, 3, 4, 5]);
    expect(parsed.ignoredTokens).toEqual([]);
  });

  it('rejects empty dataset, non-finite values, and overflow sums', () => {
    expect(() => calculateStatistics([])).toThrow();
    expect(() => calculateStatistics([Number.NaN])).toThrow();
    expect(() => calculateStatistics([1e308, 1e308])).toThrow(
      /too large to calculate/i
    );
  });
});
