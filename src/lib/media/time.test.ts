import { describe, expect, it } from 'vitest';
import {
  formatMediaTime,
  gifFrameTimestamps,
  parseMediaTime,
} from './time';

describe('media time parsing & formatting', () => {
  it('parses valid mm:ss.s, hh:mm:ss.s, and seconds strings cleanly', () => {
    expect(parseMediaTime('0:00.0')).toBe(0);
    expect(parseMediaTime('1:05.5')).toBeCloseTo(65.5, 6);
    expect(parseMediaTime('02:30')).toBe(150);
    expect(parseMediaTime('1:02:03.2')).toBeCloseTo(3723.2, 6);
    expect(parseMediaTime('12.5')).toBeCloseTo(12.5, 6);
  });

  it('rejects empty, negative, out-of-range seconds, and invalid formats', () => {
    expect(parseMediaTime('')).toBeNull();
    expect(parseMediaTime('   ')).toBeNull();
    expect(parseMediaTime('-1:00.0')).toBeNull();
    expect(parseMediaTime('-5')).toBeNull();
    expect(parseMediaTime('1:60.0')).toBeNull();
    expect(parseMediaTime('abc')).toBeNull();
    expect(parseMediaTime('1:2:3:4')).toBeNull();
  });

  it('formats durations into m:ss.s consistently', () => {
    expect(formatMediaTime(0)).toBe('0:00.0');
    expect(formatMediaTime(-3)).toBe('0:00.0');
    expect(formatMediaTime(65.5)).toBe('1:05.5');
    expect(formatMediaTime(3661.4)).toBe('1:01:01.4');
  });
});

describe('gifFrameTimestamps', () => {
  it('generates 20 timestamps 0.0..1.9 for start 0, length 2, fps 10', () => {
    const stamps = gifFrameTimestamps(0, 2, 10);
    expect(stamps).toHaveLength(20);
    expect(stamps[0]).toBe(0);
    expect(stamps[1]).toBe(0.1);
    expect(stamps[19]).toBe(1.9);
  });

  it('handles non-zero offsets and invalid inputs gracefully', () => {
    const stamps = gifFrameTimestamps(1.5, 0.5, 10);
    expect(stamps).toEqual([1.5, 1.6, 1.7, 1.8, 1.9]);
    expect(gifFrameTimestamps(-1, 2, 10)).toEqual([]);
    expect(gifFrameTimestamps(0, 0, 10)).toEqual([]);
    expect(gifFrameTimestamps(0, 2, 0)).toEqual([]);
  });
});
