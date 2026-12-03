import { describe, expect, it } from 'vitest';
import {
  computeAspectLockedHeight,
  computeAspectLockedWidth,
  computeCropToFillRect,
  computeFitInsideRect,
  computePercentageDimensions,
} from './resizeMath';

describe('resizeMath', () => {
  it('computes aspect-locked width and height with rounding', () => {
    expect(computeAspectLockedHeight(4000, 3000, 1000)).toBe(750);
    expect(computeAspectLockedWidth(4000, 3000, 750)).toBe(1000);
    expect(computeAspectLockedHeight(100, 101, 50)).toBe(51);
  });

  it('computes percentage dimensions', () => {
    expect(computePercentageDimensions(4000, 3000, 50)).toEqual({
      width: 2000,
      height: 1500,
    });
    expect(computePercentageDimensions(10, 10, 1)).toEqual({
      width: 1,
      height: 1,
    });
  });

  it('computes centre crop-to-fill rectangles', () => {
    expect(computeCropToFillRect(4000, 3000, 600, 600)).toEqual({
      sx: 500,
      sy: 0,
      sw: 3000,
      sh: 3000,
      dx: 0,
      dy: 0,
      dw: 600,
      dh: 600,
    });

    // Tall image cropped into wide target
    expect(computeCropToFillRect(1000, 2000, 200, 100)).toEqual({
      sx: 0,
      sy: 750,
      sw: 1000,
      sh: 500,
      dx: 0,
      dy: 0,
      dw: 200,
      dh: 100,
    });
  });

  it('computes fit-inside rectangles and padding offsets', () => {
    expect(computeFitInsideRect(4000, 2000, 600, 600)).toEqual({
      sx: 0,
      sy: 0,
      sw: 4000,
      sh: 2000,
      dx: 0,
      dy: 150,
      dw: 600,
      dh: 300,
    });
  });

  it('rejects non-positive inputs', () => {
    expect(() => computeAspectLockedHeight(0, 100, 50)).toThrow();
    expect(() => computePercentageDimensions(100, 100, 0)).toThrow();
    expect(() => computeCropToFillRect(100, 100, 0, 100)).toThrow();
    expect(() => computeFitInsideRect(100, 100, -1, 100)).toThrow();
  });
});
