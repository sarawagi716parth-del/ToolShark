import { describe, expect, it } from 'vitest';
import {
  formatPageSelection,
  parsePageRanges,
  parseRangeGroups,
} from './pageRanges';

describe('parsePageRanges', () => {
  it('parses ranges, single pages, open-ended ranges, and keywords', () => {
    expect(parsePageRanges('1-3, 5, 8-10', 10)).toEqual({
      pages: [1, 2, 3, 5, 8, 9, 10],
    });
    expect(parsePageRanges('8-', 10)).toEqual({ pages: [8, 9, 10] });
    expect(parsePageRanges('odd', 5)).toEqual({ pages: [1, 3, 5] });
    expect(parsePageRanges('EVEN', 5)).toEqual({ pages: [2, 4] });
    expect(parsePageRanges('All', 3)).toEqual({ pages: [1, 2, 3] });
  });

  it('keeps typed order and deduplicates repeated pages', () => {
    expect(parsePageRanges('3, 1, 3', 5)).toEqual({ pages: [3, 1] });
    expect(parsePageRanges('4-5, 1-2, 4', 5)).toEqual({ pages: [4, 5, 1, 2] });
  });

  it('returns clear errors on invalid, zero, out-of-range, reversed, or empty input', () => {
    expect(parsePageRanges('0', 10)).toHaveProperty('error');
    expect(parsePageRanges('11', 10)).toEqual({
      error: "Page 11 doesn't exist, this PDF has 10 pages.",
    });
    expect(parsePageRanges('5-3', 10)).toEqual({
      error: 'Write ranges low to high, like 3-5.',
    });
    expect(parsePageRanges('abc', 10)).toHaveProperty('error');
    expect(parsePageRanges('', 10)).toHaveProperty('error');
    expect(parsePageRanges('1, , 2', 10)).toHaveProperty('error');
    expect(parsePageRanges('even', 1)).toHaveProperty('error');
    expect(parsePageRanges('1', 0)).toHaveProperty('error');
  });
});

describe('parseRangeGroups', () => {
  it('returns each comma-separated item as its own group', () => {
    expect(parseRangeGroups('1-2, 4', 5)).toEqual([[1, 2], [4]]);
    expect(parseRangeGroups('1-2, 3-', 5)).toEqual([
      [1, 2],
      [3, 4, 5],
    ]);
  });

  it('returns an error object when any group is invalid', () => {
    expect(parseRangeGroups('1-2, 9', 5)).toHaveProperty('error');
    expect(parseRangeGroups('', 5)).toHaveProperty('error');
  });
});

describe('formatPageSelection', () => {
  it('collapses contiguous pages into sorted ranges', () => {
    expect(formatPageSelection([5, 1, 3, 2, 5])).toBe('1-3, 5');
    expect(formatPageSelection([])).toBe('');
  });
});
