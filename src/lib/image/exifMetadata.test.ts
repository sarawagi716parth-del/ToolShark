import { describe, expect, it } from 'vitest';
import { readExifSummary } from './exifMetadata';

function buildMinimalExifJpeg(orientation: number): Uint8Array {
  // Minimal valid JPEG SOI + APP1 (TIFF big-endian with Orientation + Make) + EOI
  const makeStr = 'TestCam\0';
  const ifd0Start = 8;
  const ifd0Size = 2 + 2 * 12 + 4; // 2 entries
  const makeOff = ifd0Start + ifd0Size;
  const tiffLen = makeOff + makeStr.length;

  const tiff = new Uint8Array(tiffLen);
  const view = new DataView(tiff.buffer);
  tiff[0] = 0x4d;
  tiff[1] = 0x4d;
  view.setUint16(2, 42);
  view.setUint32(4, ifd0Start);

  view.setUint16(ifd0Start, 2);
  // 0x010F Make (ASCII)
  view.setUint16(ifd0Start + 2, 0x010f);
  view.setUint16(ifd0Start + 4, 2);
  view.setUint32(ifd0Start + 6, makeStr.length);
  view.setUint32(ifd0Start + 10, makeOff);

  // 0x0112 Orientation (SHORT)
  view.setUint16(ifd0Start + 14, 0x0112);
  view.setUint16(ifd0Start + 16, 3);
  view.setUint32(ifd0Start + 18, 1);
  view.setUint16(ifd0Start + 22, orientation);
  view.setUint16(ifd0Start + 24, 0);

  view.setUint32(ifd0Start + 26, 0);

  for (let i = 0; i < makeStr.length; i++) {
    tiff[makeOff + i] = makeStr.charCodeAt(i);
  }

  const segLen = 2 + 6 + tiffLen;
  const out = new Uint8Array(2 + 2 + segLen + 2);
  out[0] = 0xff;
  out[1] = 0xd8;
  out[2] = 0xff;
  out[3] = 0xe1;
  out[4] = (segLen >> 8) & 0xff;
  out[5] = segLen & 0xff;
  out.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 6);
  out.set(tiff, 12);
  out[out.length - 2] = 0xff;
  out[out.length - 1] = 0xd9;
  return out;
}

describe('exifMetadata', () => {
  it('returns empty summary for files without EXIF metadata or invalid bytes', async () => {
    const empty = new Blob([]);
    expect(await readExifSummary(empty)).toEqual({
      hasMetadata: false,
      camera: null,
      dateTaken: null,
      gps: null,
      hasGps: false,
      software: null,
      otherTagCount: 0,
      orientation: null,
    });

    const junk = new Blob([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])]);
    const res = await readExifSummary(junk);
    expect(res.hasMetadata).toBe(false);
    expect(res.hasGps).toBe(false);
  });

  it('reads numeric Orientation and Make accurately', async () => {
    const jpeg = buildMinimalExifJpeg(6);
    const copy = new Uint8Array(jpeg.byteLength);
    copy.set(jpeg);
    const summary = await readExifSummary(new Blob([copy], { type: 'image/jpeg' }));
    expect(summary.hasMetadata).toBe(true);
    expect(summary.camera).toBe('TestCam');
    expect(summary.orientation).toBe(6);
  });
});
