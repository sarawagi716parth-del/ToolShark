import { describe, expect, it } from 'vitest';
import { computeRenderScale, PDF_MAX_RENDER_PIXELS } from './renderScale';

describe('computeRenderScale', () => {
  it('computes A4 scale at 150 DPI without reduction', () => {
    const res = computeRenderScale(595.28, 841.89, 150, PDF_MAX_RENDER_PIXELS);
    expect(res.scale).toBeCloseTo(150 / 72, 4);
    expect(res.reduced).toBe(false);
    expect(res.pixelWidth * res.pixelHeight).toBeLessThanOrEqual(PDF_MAX_RENDER_PIXELS);
  });

  it('caps large 2000x2000 pt pages at 300 DPI under 16,000,000 pixels', () => {
    const res = computeRenderScale(2000, 2000, 300, PDF_MAX_RENDER_PIXELS);
    expect(res.reduced).toBe(true);
    expect(res.scale).toBeCloseTo(2, 4);
    expect(res.pixelWidth * res.pixelHeight).toBeLessThanOrEqual(PDF_MAX_RENDER_PIXELS);
  });

  it('throws on invalid zero or negative dimensions', () => {
    expect(() => computeRenderScale(0, 842, 150)).toThrow();
    expect(() => computeRenderScale(595, 842, 0)).toThrow();
    expect(() => computeRenderScale(595, -10, 150)).toThrow();
  });
});
