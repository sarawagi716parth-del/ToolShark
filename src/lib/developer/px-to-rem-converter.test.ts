import { describe, expect, it } from 'vitest';
import {
  buildCommonCssScale,
  pxToRem,
  pxToVw,
  remToPx,
  vwToPx,
} from './px-to-rem-converter';

describe('px-to-rem-converter', () => {
  it('converts px <-> rem and px <-> vw cleanly with trimmed decimals', () => {
    expect(pxToRem(24, 16)).toBe('1.5rem');
    expect(remToPx(1.25, 16)).toBe('20px');
    expect(pxToRem(24, 10)).toBe('2.4rem');
    expect(pxToVw(72, 1440)).toBe('5vw');
    expect(vwToPx(2.5, 1440)).toBe('36px');
    expect(pxToRem(0, 16)).toBe('0rem');
  });

  it('builds common size table and rejects non-positive base or viewport', () => {
    const table = buildCommonCssScale(16, 1440);
    expect(table.find((r) => r.px === 24)).toEqual({
      px: 24,
      rem: '1.5rem',
      vw: '1.6667vw',
    });

    expect(() => pxToRem(16, 0)).toThrow();
    expect(() => pxToVw(16, -100)).toThrow();
  });
});
