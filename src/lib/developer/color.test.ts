import { describe, expect, it } from 'vitest';
import { convertColor } from './color';

describe('color converter & OKLCH math', () => {
  it('converts #ff0000 and #3366cc to exact HSL and OKLCH strings', () => {
    const red = convertColor('#ff0000');
    expect(red.hslCss).toBe('hsl(0, 100%, 50%)');
    expect(red.oklchCss).toBe('oklch(62.80% 0.2577 29.23)');

    const blue = convertColor('#3366cc');
    expect(blue.rgbCss).toBe('rgb(51, 102, 204)');
    expect(blue.hslCss).toBe('hsl(220, 60%, 50%)');
    expect(blue.oklchCss).toBe('oklch(53.25% 0.1679 262.29)');
    expect(blue.clipped).toBe(false);
  });

  it('sets hue to 0 for greys and round-trips OKLCH back within 1 channel step', () => {
    const white = convertColor('#fff');
    expect(white.oklchCss).toBe('oklch(100.00% 0.0000 0)');

    const orig = convertColor('#3366cc');
    const roundTrip = convertColor(orig.oklchCss);
    expect(Math.abs(roundTrip.rgba.r - orig.rgba.r)).toBeLessThanOrEqual(1);
    expect(Math.abs(roundTrip.rgba.g - orig.rgba.g)).toBeLessThanOrEqual(1);
    expect(Math.abs(roundTrip.rgba.b - orig.rgba.b)).toBeLessThanOrEqual(1);
  });

  it('flags out-of-gamut OKLCH colors as clipped and calculates accurate WCAG contrast', () => {
    const outOfGamut = convertColor('oklch(70% 0.4 150)');
    expect(outOfGamut.clipped).toBe(true);

    const gray777 = convertColor('#777777');
    expect(gray777.onWhite.ratio).toBe(4.48);
    expect(gray777.onWhite.aa).toBe(false);
    expect(gray777.onWhite.aaLarge).toBe(true);

    const blue = convertColor('#3366cc');
    expect(blue.onWhite.ratio).toBe(5.37);
    expect(blue.onWhite.aa).toBe(true);
    expect(blue.onWhite.aaa).toBe(false);
  });

  it('round-trips 2,000 random hex colours through HSL within 1 channel step', () => {
    let seed = 0x12345678;
    const nextRand = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    for (let i = 0; i < 2000; i += 1) {
      const r = Math.floor(nextRand() * 256);
      const g = Math.floor(nextRand() * 256);
      const b = Math.floor(nextRand() * 256);
      const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
      const converted = convertColor(hex);
      const back = convertColor(converted.hslCss);
      expect(Math.abs(back.rgba.r - r), `${hex} -> ${converted.hslCss}`).toBeLessThanOrEqual(1);
      expect(Math.abs(back.rgba.g - g), `${hex} -> ${converted.hslCss}`).toBeLessThanOrEqual(1);
      expect(Math.abs(back.rgba.b - b), `${hex} -> ${converted.hslCss}`).toBeLessThanOrEqual(1);
    }
  });

  it('rejects empty and invalid color strings cleanly', () => {
    expect(() => convertColor('')).toThrow();
    expect(() => convertColor('not-a-color')).toThrow();
  });
});
