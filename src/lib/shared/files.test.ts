import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  formatBytes,
  makeZip,
  outputFilename,
  percentSaved,
  renameWithExtension,
} from './files';

describe('shared file helpers', () => {
  it('formats byte sizes cleanly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(-10)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1048576)).toBe('1 MB');
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });

  it('computes percent saved including negative growth', () => {
    expect(percentSaved(1000, 250)).toBe(75);
    expect(percentSaved(1000, 1000)).toBe(0);
    expect(percentSaved(1000, 1200)).toBe(-20);
    expect(percentSaved(0, 100)).toBe(0);
  });

  it('renames file extensions accurately', () => {
    expect(renameWithExtension('photo.HEIC', 'jpg')).toBe('photo.jpg');
    expect(renameWithExtension('my.photo.png', 'webp')).toBe('my.photo.webp');
    expect(renameWithExtension('photo', 'jpg')).toBe('photo.jpg');
    expect(renameWithExtension('photo.png', '.jpg')).toBe('photo.jpg');
  });

  it('builds clear output filenames with suffix and optional extension', () => {
    expect(outputFilename('photo.jpg', '50kb', 'jpg')).toBe('photo-50kb.jpg');
    expect(outputFilename('photo.jpg', '200x230', 'jpg')).toBe('photo-200x230.jpg');
    expect(outputFilename('photo.jpg', 'clean')).toBe('photo-clean.jpg');
    expect(outputFilename('photo.HEIC', '', 'jpg')).toBe('photo.jpg');
    expect(outputFilename('my.photo.jpg', 'converted', 'jpg')).toBe('my.photo-converted.jpg');
    expect(outputFilename('photo', 'clean')).toBe('photo-clean');
  });

  it('creates a valid ZIP and deduplicates duplicate names with -2, -3', async () => {
    const enc = new TextEncoder();
    const blob = await makeZip([
      { name: 'photo.jpg', data: enc.encode('first') },
      { name: 'photo.jpg', data: enc.encode('second') },
      { name: 'photo.jpg', data: enc.encode('third') },
      { name: 'readme', data: enc.encode('plain') },
      { name: 'readme', data: enc.encode('plain2') },
    ]);

    expect(blob.type).toBe('application/zip');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const unpacked = unzipSync(bytes);
    expect(Object.keys(unpacked).sort()).toEqual([
      'photo-2.jpg',
      'photo-3.jpg',
      'photo.jpg',
      'readme',
      'readme-2',
    ]);
    const dec = new TextDecoder();
    expect(dec.decode(unpacked['photo.jpg'])).toBe('first');
    expect(dec.decode(unpacked['photo-2.jpg'])).toBe('second');
    expect(dec.decode(unpacked['photo-3.jpg'])).toBe('third');
  });

  it('rejects empty ZIP inputs', async () => {
    await expect(makeZip([])).rejects.toThrow();
  });
});
