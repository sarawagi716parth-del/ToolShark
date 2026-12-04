import { describe, expect, it } from 'vitest';
import {
  capDimensionsToShortSide,
  planCompression,
  shortSideCapForBitrate,
} from './compressPlan';

describe('planCompression', () => {
  it('calculates 60 s video at 10 MB with 96 kbps audio: (10_000_000*8*0.92 - 96_000*60)/60 ≈ 1,131 kbps and max 480p', () => {
    const plan = planCompression({
      sourceSizeBytes: 50_000_000,
      durationSec: 60,
      displayWidth: 1920,
      displayHeight: 1080,
      mode: 'target',
      targetMB: 10,
      audioAction: 'aac',
    });

    expect(plan.status).toBe('ok');
    if (plan.status !== 'ok') return;

    // (10,000,000 * 8 * 0.92 - 96,000 * 60) / 60 = 67,840,000 / 60 = 1,130,667 bps (~1,131 kbps)
    expect(plan.videoBitrateBps).toBeCloseTo(1_130_667, -2);
    expect(plan.audioBitrateBps).toBe(96_000);
    expect(plan.maxShortSidePx).toBe(480);
    expect(plan.width).toBe(854);
    expect(plan.height).toBe(480);
  });

  it('rejects a 60-minute video at 10 MB as too long and suggests trim/larger target', () => {
    const plan = planCompression({
      sourceSizeBytes: 500_000_000,
      durationSec: 3600,
      displayWidth: 1280,
      displayHeight: 720,
      mode: 'target',
      targetMB: 10,
      audioAction: 'aac',
    });

    expect(plan.status).toBe('too-long');
    if (plan.status !== 'too-long') return;
    expect(plan.message).toContain('too long to fit in 10 MB');
    expect(plan.maxDurationMinutes).toBeGreaterThanOrEqual(4);
    expect(plan.maxDurationMinutes).toBeLessThanOrEqual(6);
  });

  it('returns already-under when source is smaller than or equal to target', () => {
    const plan = planCompression({
      sourceSizeBytes: 263_032,
      durationSec: 3,
      displayWidth: 640,
      displayHeight: 360,
      mode: 'target',
      targetMB: 10,
      audioAction: 'aac',
    });

    expect(plan).toEqual({
      status: 'already-under',
      targetBytes: 10_000_000,
      targetMB: 10,
    });
  });

  it('never upscales a 360p source and preserves portrait orientation with even dimensions', () => {
    const highPlan = planCompression({
      sourceSizeBytes: 25_000_000,
      durationSec: 10,
      displayWidth: 640,
      displayHeight: 360,
      mode: 'target',
      targetMB: 10,
      audioAction: 'none',
    });
    expect(highPlan.status).toBe('ok');
    if (highPlan.status === 'ok') {
      expect(highPlan.maxShortSidePx).toBe(1080);
      expect(highPlan.width).toBe(640);
      expect(highPlan.height).toBe(360);
    }

    const portrait = capDimensionsToShortSide(360, 640, 480);
    expect(portrait).toEqual({ width: 360, height: 640 });

    const downscaledPortrait = capDimensionsToShortSide(720, 1280, 480);
    expect(downscaledPortrait).toEqual({ width: 480, height: 854 });

    const oddAspect = capDimensionsToShortSide(1001, 555, 480);
    expect(oddAspect.width % 2).toBe(0);
    expect(oddAspect.height % 2).toBe(0);
  });

  it('maps bitrate thresholds cleanly to resolution caps', () => {
    expect(shortSideCapForBitrate(2_500_000)).toBe(1080);
    expect(shortSideCapForBitrate(1_200_000)).toBe(720);
    expect(shortSideCapForBitrate(600_000)).toBe(480);
    expect(shortSideCapForBitrate(599_999)).toBe(360);
  });

  it('computes Quality presets (High 70%, Medium 45%, Low 25%) without dropping portrait shape', () => {
    const low = planCompression({
      sourceSizeBytes: 300_000,
      durationSec: 3,
      displayWidth: 360,
      displayHeight: 640,
      mode: 'quality',
      quality: 'low',
      audioAction: 'copy',
      sourceAudioBitrateBps: 128_000,
      sourceVideoBitrateBps: 800_000,
    });

    expect(low.status).toBe('ok');
    if (low.status !== 'ok') return;
    expect(low.videoBitrateBps).toBe(200_000);
    expect(low.maxShortSidePx).toBe(480);
    expect(low.width).toBe(360);
    expect(low.height).toBe(640);
  });
});
