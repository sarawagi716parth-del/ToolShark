import { zlibSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { decodeFlateImage } from './flateDecode';

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function encodePngRows(
  rows: Uint8Array[],
  filterTypes: number[],
  bpp: number
): Uint8Array {
  const rowLen = rows[0].length;
  const out = new Uint8Array(rows.length * (rowLen + 1));

  for (let y = 0; y < rows.length; y += 1) {
    const fType = filterTypes[y];
    const row = rows[y];
    const prev = y > 0 ? rows[y - 1] : null;
    const outStart = y * (rowLen + 1);
    out[outStart] = fType;

    for (let x = 0; x < rowLen; x += 1) {
      const a = x >= bpp ? row[x - bpp] : 0;
      const b = prev ? prev[x] : 0;
      const c = x >= bpp && prev ? prev[x - bpp] : 0;

      let val: number;
      if (fType === 0) val = row[x];
      else if (fType === 1) val = (row[x] - a) & 0xff;
      else if (fType === 2) val = (row[x] - b) & 0xff;
      else if (fType === 3) val = (row[x] - Math.floor((a + b) / 2)) & 0xff;
      else if (fType === 4) val = (row[x] - paeth(a, b, c)) & 0xff;
      else throw new Error('bad filter');

      out[outStart + 1 + x] = val;
    }
  }
  return zlibSync(out);
}

describe('decodeFlateImage', () => {
  it('decodes raw uncompressed predictor=1 grayscale and RGB streams', () => {
    const grayRaw = zlibSync(new Uint8Array([10, 200]));
    expect(Array.from(decodeFlateImage(grayRaw, 2, 1, 1, 1, 2))).toEqual([
      10, 10, 10, 255, 200, 200, 200, 255,
    ]);

    const rgbRaw = zlibSync(new Uint8Array([10, 20, 30, 40, 50, 60]));
    expect(Array.from(decodeFlateImage(rgbRaw, 2, 1, 3, 1, 2))).toEqual([
      10, 20, 30, 255, 40, 50, 60, 255,
    ]);
  });

  it('decodes all 5 PNG filter types (None, Sub, Up, Average, Paeth) across scanlines', () => {
    // 2x5 RGB pixels (6 bytes per row) so every PNG filter runs on a distinct row
    const rows = [
      new Uint8Array([10, 20, 30, 100, 110, 120]), // filter 0: None
      new Uint8Array([15, 25, 35, 200, 210, 220]), // filter 1: Sub
      new Uint8Array([50, 60, 70, 80, 90, 100]),   // filter 2: Up
      new Uint8Array([120, 130, 140, 150, 160, 170]), // filter 3: Average
      new Uint8Array([255, 1, 42, 99, 180, 210]),  // filter 4: Paeth
    ];
    const compressed = encodePngRows(rows, [0, 1, 2, 3, 4], 3);
    const rgba = decodeFlateImage(compressed, 2, 5, 3, 15, 2);

    expect(rgba).toHaveLength(2 * 5 * 4);
    for (let y = 0; y < 5; y += 1) {
      const base = y * 8;
      expect([rgba[base], rgba[base + 1], rgba[base + 2], rgba[base + 3]]).toEqual([
        rows[y][0],
        rows[y][1],
        rows[y][2],
        255,
      ]);
      expect([rgba[base + 4], rgba[base + 5], rgba[base + 6], rgba[base + 7]]).toEqual([
        rows[y][3],
        rows[y][4],
        rows[y][5],
        255,
      ]);
    }
  });

  it('rejects unsupported predictors or component counts cleanly', () => {
    const raw = zlibSync(new Uint8Array([1, 2, 3]));
    expect(() => decodeFlateImage(raw, 1, 1, 4, 1, 1)).toThrow();
    expect(() => decodeFlateImage(raw, 1, 1, 3, 2, 1)).toThrow('predictor');
    expect(() => decodeFlateImage(raw, 0, 1, 3, 1, 1)).toThrow();
  });
});
