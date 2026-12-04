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
  it('removes JPEG APP1, APP13, and COM while keeping APP0, APP2 ICC, and scan data byte-for-byte', () => {
    const soi = [0xff, 0xd8];
    const app0 = makeJpegSegment(0xe0, [0x4a, 0x46, 0x49, 0x46, 0x00]);
    const app1 = makeJpegSegment(0xe1, [0x45, 0x78, 0x69, 0x66, 0x00, 0x00]);
    const iccApp2 = makeJpegSegment(0xe2, [
      0x49, 0x43, 0x43, 0x5f, 0x50, 0x52, 0x4f, 0x46, 0x49, 0x4c, 0x45, 0x00, 0x01,
    ]); // ICC_PROFILE\0
    const mpfApp2 = makeJpegSegment(0xe2, [0x4d, 0x50, 0x46, 0x00, 0x4d, 0x4d]); // MPF\0
    const app13 = makeJpegSegment(0xed, [0x50, 0x68, 0x6f, 0x74]);
    const com = makeJpegSegment(0xfe, [0x43, 0x6f, 0x6d, 0x6d]);
    const sosAndImage = [0xff, 0xda, 0x00, 0x08, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0xaa, 0xbb, 0xff, 0xd9];

    const input = new Uint8Array([
      ...soi,
      ...app0,
      ...app1,
      ...iccApp2,
      ...mpfApp2,
      ...app13,
      ...com,
      ...sosAndImage,
    ]);
    const expected = new Uint8Array([...soi, ...app0, ...iccApp2, ...sosAndImage]);

    const output = stripJpegMetadata(input);
    expect(output.trailingBytesRemoved).toBe(0);
    expect(Array.from(output.bytes)).toEqual(Array.from(expected));
  });

  it('drops trailing data appended after EOI and reports exact trailingBytesRemoved', () => {
    const primary = [
      0xff, 0xd8,
      ...makeJpegSegment(0xe0, [0x4a, 0x46, 0x49, 0x46, 0x00]),
      0xff, 0xda, 0x00, 0x08, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x11, 0x22,
      0xff, 0xd9,
    ];
    const trailer = new Array<number>(5000).fill(0x41);
    const input = new Uint8Array([...primary, ...trailer]);

    const output = stripJpegMetadata(input);
    expect(output.trailingBytesRemoved).toBe(5000);
    expect(Array.from(output.bytes)).toEqual(primary);
    expect(output.bytes[output.bytes.length - 2]).toBe(0xff);
    expect(output.bytes[output.bytes.length - 1]).toBe(0xd9);
  });

  it('handles progressive multi-scan JPEGs with FF D9 inside an inter-scan DHT payload', () => {
    const soi = [0xff, 0xd8];
    const scan1 = [0xff, 0xda, 0x00, 0x06, 0x01, 0x00, 0x00, 0x00, 0xaa, 0xbb];
    // DHT between scans whose table bytes happen to contain 0xFF 0xD9
    const interScanDht = makeJpegSegment(0xc4, [0x00, 0xff, 0xd9, 0x12, 0x34]);
    const interScanApp1 = makeJpegSegment(0xe1, [0x45, 0x78, 0x69, 0x66]);
    const scan2 = [0xff, 0xda, 0x00, 0x06, 0x01, 0x01, 0x02, 0x03, 0xcc, 0xdd];
    const eoi = [0xff, 0xd9];

    const input = new Uint8Array([
      ...soi,
      ...scan1,
      ...interScanDht,
      ...interScanApp1,
      ...scan2,
      ...eoi,
      0x99,
      0x88,
    ]);
    const expected = new Uint8Array([
      ...soi,
      ...scan1,
      ...interScanDht,
      ...scan2,
      ...eoi,
    ]);

    const output = stripJpegMetadata(input);
    expect(output.trailingBytesRemoved).toBe(2);
    expect(Array.from(output.bytes)).toEqual(Array.from(expected));
  });

  it('preserves escaped FF 00 and restart markers FF D3 inside compressed scan data', () => {
    const soi = [0xff, 0xd8];
    const scan = [
      0xff, 0xda, 0x00, 0x06, 0x01, 0x00, 0x00, 0x00,
      0x12, 0xff, 0x00, 0x34, 0xff, 0xd3, 0x56,
      0xff, 0xd9,
    ];
    const input = new Uint8Array([...soi, ...scan]);
    const output = stripJpegMetadata(input);
    expect(output.trailingBytesRemoved).toBe(0);
    expect(Array.from(output.bytes)).toEqual(Array.from(input));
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
