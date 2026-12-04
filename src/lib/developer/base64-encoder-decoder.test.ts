import { describe, expect, it } from 'vitest';
import {
  buildDataUrl,
  decodeBase64ToBytes,
  decodeBase64ToText,
  detectBinaryFileType,
  encodeBytesToBase64,
  encodeTextToBase64,
} from './base64-encoder-decoder';

describe('base64-encoder-decoder', () => {
  it('encodes ASCII, UTF-8 Devanagari, and URL-safe Base64 cleanly', () => {
    expect(encodeTextToBase64('Hello, World!')).toBe('SGVsbG8sIFdvcmxkIQ==');
    expect(encodeTextToBase64('नमस्ते')).toBe('4KSo4KSu4KS44KWN4KSk4KWH');
    expect(encodeTextToBase64('??>>')).toBe('Pz8+Pg==');
    expect(encodeTextToBase64('??>>', true)).toBe('Pz8-Pg');
  });

  it('decodes standard, URL-safe, unpadded, whitespace-containing, and data URL Base64', () => {
    expect(decodeBase64ToText('SGVsbG8sIFdvcmxkIQ')).toBe('Hello, World!');
    expect(decodeBase64ToText('  4KSo4KSu\n4KS44KWN4KSk4KWH  ')).toBe('नमस्ते');
    expect(decodeBase64ToText('Pz8-Pg')).toBe('??>>');

    const raw = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x01, 0x02]);
    const dataUrl = buildDataUrl(raw, 'image/png');
    expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(Array.from(decodeBase64ToBytes(dataUrl))).toEqual(Array.from(raw));
  });

  it('rejects invalid Base64 and detects magic file signatures cleanly', () => {
    expect(() => decodeBase64ToText('SGV$')).toThrow("This isn't valid Base64.");
    expect(() => decodeBase64ToText('A')).toThrow("This isn't valid Base64.");

    expect(detectBinaryFileType(new Uint8Array([0x89, 0x50, 0x4e, 0x47])).ext).toBe('png');
    expect(detectBinaryFileType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])).ext).toBe('jpg');
    expect(detectBinaryFileType(new Uint8Array([0x25, 0x50, 0x44, 0x46])).ext).toBe('pdf');
    expect(detectBinaryFileType(new Uint8Array([0x47, 0x49, 0x46, 0x38])).ext).toBe('gif');
    expect(detectBinaryFileType(new Uint8Array([0x50, 0x4b, 0x03, 0x04])).ext).toBe('zip');
    expect(detectBinaryFileType(new Uint8Array([1, 2, 3, 4])).ext).toBe('bin');

    expect(encodeBytesToBase64(new Uint8Array(0))).toBe('');
    expect(decodeBase64ToText('')).toBe('');
  });
});
