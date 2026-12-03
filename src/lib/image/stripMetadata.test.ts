import { describe, expect, it } from 'vitest';
import { stripJpegMetadata, stripPngMetadata } from './stripMetadata';

function makeJpegSegment(marker: number, payload: number[]): number[] {
  const len = payload.length + 2;
  return [0xff, marker, (len >> 8) & 0xff, len & 0xff, ...payload];
}

function makePngChunk(type: string, data: number[]): number[] {
  const len = data.length;
  return [
    (len >> 24) & 0xff,
    (len >> 16) & 0xff,
    (len >> 8) & 0xff,
    len & 0xff,
    type.charCodeAt(0),
    type.charCodeAt(1),
    type.charCodeAt(2),
    type.charCodeAt(3),
    ...data,
    0x11,
    0x22,
    0x33,
    0x44, // fake CRC
  ];
}

describe('stripMetadata', () => {
  it('removes JPEG APP1, APP13, and COM while keeping APP0, APP2, and scan data byte-for-byte', () => {
    const soi = [0xff, 0xd8];
    const app0 = makeJpegSegment(0xe0, [0x4a, 0x46, 0x49, 0x46, 0x00]);
    const app1 = makeJpegSegment(0xe1, [0x45, 0x78, 0x69, 0x66, 0x00, 0x00]);
    const app2 = makeJpegSegment(0xe2, [0x49, 0x43, 0x43, 0x5f]); // ICC profile
    const app13 = makeJpegSegment(0xed, [0x50, 0x68, 0x6f, 0x74]);
    const com = makeJpegSegment(0xfe, [0x43, 0x6f, 0x6d, 0x6d]);
    const sosAndImage = [0xff, 0xda, 0x00, 0x08, 0x01, 0x02, 0x03, 0xff, 0xd9];

    const input = new Uint8Array([
      ...soi,
      ...app0,
      ...app1,
      ...app2,
      ...app13,
      ...com,
      ...sosAndImage,
    ]);
    const expected = new Uint8Array([...soi, ...app0, ...app2, ...sosAndImage]);

    const output = stripJpegMetadata(input);
    expect(Array.from(output)).toEqual(Array.from(expected));
  });

  it('removes PNG eXIf, tEXt, iTXt, and zTXt while keeping IHDR, IDAT, and IEND intact', () => {
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    const ihdr = makePngChunk('IHDR', [0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
    const exif = makePngChunk('eXIf', [0x4d, 0x4d, 0x00, 0x2a]);
    const text = makePngChunk('tEXt', [0x41, 0x75, 0x74, 0x68, 0x00, 0x58]);
    const itxt = makePngChunk('iTXt', [0x58, 0x4d, 0x50]);
    const ztxt = makePngChunk('zTXt', [0x5a, 0x49, 0x50]);
    const idat = makePngChunk('IDAT', [0x78, 0x9c, 0x63, 0x00]);
    const iend = makePngChunk('IEND', []);

    const input = new Uint8Array([
      ...sig,
      ...ihdr,
      ...exif,
      ...text,
      ...itxt,
      ...ztxt,
      ...idat,
      ...iend,
    ]);
    const expected = new Uint8Array([...sig, ...ihdr, ...idat, ...iend]);

    const output = stripPngMetadata(input);
    expect(Array.from(output)).toEqual(Array.from(expected));
  });

  it('throws on invalid or truncated JPEG and PNG byte arrays', () => {
    expect(() => stripJpegMetadata(new Uint8Array([1, 2, 3, 4]))).toThrow();
    expect(() =>
      stripJpegMetadata(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x20]))
    ).toThrow();
    expect(() => stripPngMetadata(new Uint8Array([1, 2, 3, 4]))).toThrow();
    expect(() =>
      stripPngMetadata(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]))
    ).toThrow();
  });
});
