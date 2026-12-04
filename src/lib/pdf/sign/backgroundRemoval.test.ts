import { describe, expect, it } from 'vitest';
import {
  findNonTransparentBounds,
  removeWhiteBackground,
} from './backgroundRemoval';

describe('removeWhiteBackground', () => {
  it('makes pixels brighter than threshold transparent and keeps dark ink', () => {
    // 3x1 pixels: dark ink (20,20,20), near-threshold (225,225,225), white (245,245,245)
    const input = new Uint8ClampedArray([
      20, 20, 20, 255,
      225, 225, 225, 255,
      245, 245, 245, 255,
    ]);
    const out = removeWhiteBackground(input, 3, 1, 230);
    expect(out[3]).toBe(255);
    expect(out[7]).toBe(255);
    expect(out[11]).toBe(0);
  });

  it('preserves colored blue ink while removing white background', () => {
    const input = new Uint8ClampedArray([
      20, 90, 220, 255,   // blue ink (~86 brightness)
      250, 250, 250, 255, // white background
    ]);
    const out = removeWhiteBackground(input, 2, 1, 230);
    expect(out[3]).toBe(255);
    expect(out[7]).toBe(0);
  });

  it('validates dimensions, threshold, and buffer size', () => {
    const tiny = new Uint8ClampedArray(4);
    expect(() => removeWhiteBackground(tiny, 0, 1, 230)).toThrow();
    expect(() => removeWhiteBackground(tiny, 1, 1, 300)).toThrow();
    expect(() => removeWhiteBackground(tiny, 2, 2, 230)).toThrow();
  });
});

describe('findNonTransparentBounds', () => {
  it('returns padded bounding box around drawn pixels and null when empty', () => {
    const empty = new Uint8ClampedArray(10 * 10 * 4);
    expect(findNonTransparentBounds(empty, 10, 10, 2)).toBeNull();

    const buf = new Uint8ClampedArray(10 * 10 * 4);
    // Mark (4, 5) opaque
    const idx = (5 * 10 + 4) * 4;
    buf[idx + 3] = 255;
    expect(findNonTransparentBounds(buf, 10, 10, 2)).toEqual({
      x: 2,
      y: 3,
      width: 5,
      height: 5,
    });
  });
});
