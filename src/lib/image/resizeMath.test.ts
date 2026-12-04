import { describe, expect, it } from 'vitest';
import {
  computeAspectLockedHeight,
  computeAspectLockedWidth,
  computeCropToFillRect,
  computeDownscaleSteps,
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

  it('computes progressive halving downscale steps', () => {
    expect(computeDownscaleSteps(4000, 3000, 200, 150)).toEqual([
      { width: 2000, height: 1500 },
      { width: 1000, height: 750 },
      { width: 500, height: 375 },
      { width: 250, height: 188 },
      { width: 200, height: 150 },
    ]);

    // When target is >= half of source, draws in a single step
    expect(computeDownscaleSteps(1000, 800, 600, 480)).toEqual([
      { width: 600, height: 480 },
    ]);
    expect(computeDownscaleSteps(1000, 800, 500, 400)).toEqual([
      { width: 500, height: 400 },
    ]);
  });

  it('rejects non-positive inputs', () => {
    expect(() => computeAspectLockedHeight(0, 100, 50)).toThrow();
    expect(() => computePercentageDimensions(100, 100, 0)).toThrow();
    expect(() => computeCropToFillRect(100, 100, 0, 100)).toThrow();
    expect(() => computeFitInsideRect(100, 100, -1, 100)).toThrow();
    expect(() => computeDownscaleSteps(0, 100, 50, 50)).toThrow();
  });
});
