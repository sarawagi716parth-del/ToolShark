import type { Mp4AudioPlanAction } from './audioPlan';

export type CompressionMode = 'target' | 'quality';
export type CompressionQualityPreset = 'high' | 'medium' | 'low';

export interface CompressionPlanInput {
  sourceSizeBytes: number;
  durationSec: number;
  displayWidth: number;
  displayHeight: number;
  mode: CompressionMode;
  targetMB?: number;
  quality?: CompressionQualityPreset;
  audioAction: Mp4AudioPlanAction;
  sourceAudioBitrateBps?: number | null;
  sourceVideoBitrateBps?: number | null;
}

export type CompressionPlanResult =
  | {
      status: 'already-under';
      targetBytes: number;
      targetMB: number;
    }
  | {
      status: 'too-long';
      targetMB: number;
      maxDurationMinutes: number;
      message: string;
    }
  | {
      status: 'ok';
      mode: CompressionMode;
      targetBytes: number | null;
      videoBitrateBps: number;
      audioBitrateBps: number;
      maxShortSidePx: number;
      width: number;
      height: number;
    };

export const MIN_VIDEO_BITRATE_BPS = 150_000;
export const TARGET_SAFETY_OVERHEAD = 0.92;
export const BYTES_PER_DECIMAL_MB = 1_000_000;

export function toEvenDimension(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

/**
 * Caps video dimensions so the shorter side does not exceed `capShortSide`,
 * never upscaling, keeping aspect ratio, and rounding to even numbers.
 */
export function capDimensionsToShortSide(
  displayWidth: number,
  displayHeight: number,
  capShortSide: number
): { width: number; height: number } {
  const srcW = Math.max(2, displayWidth);
  const srcH = Math.max(2, displayHeight);
  const shortSide = Math.min(srcW, srcH);

  if (shortSide <= capShortSide) {
    return {
      width: toEvenDimension(srcW),
      height: toEvenDimension(srcH),
    };
  }

  const scale = capShortSide / shortSide;
  const scaledW = toEvenDimension(srcW * scale);
  const scaledH = toEvenDimension(srcH * scale);
  return {
    width: Math.max(2, scaledW),
    height: Math.max(2, scaledH),
  };
}

/**
 * Resolves effective audio bitrate in bps for sizing math.
 */
export function resolvePlanAudioBitrate(params: {
  audioAction: Mp4AudioPlanAction;
  sourceAudioBitrateBps?: number | null;
  sourceSizeBytes: number;
  durationSec: number;
}): number {
  const { audioAction, sourceAudioBitrateBps, sourceSizeBytes, durationSec } = params;
  switch (audioAction) {
    case 'none':
      return 0;
    case 'aac':
      return 96_000;
    case 'mp3':
      return 128_000;
    case 'copy': {
      if (
        sourceAudioBitrateBps != null &&
        Number.isFinite(sourceAudioBitrateBps) &&
        sourceAudioBitrateBps > 0
      ) {
        return sourceAudioBitrateBps;
      }
      if (Number.isFinite(durationSec) && durationSec > 0 && sourceSizeBytes > 0) {
        const totalBps = (sourceSizeBytes * 8) / durationSec;
        return Math.min(128_000, Math.max(48_000, Math.round(totalBps * 0.2)));
      }
      return 128_000;
    }
  }
}

/**
 * Picks resolution cap from video bitrate:
 * >= 2.5 Mbps -> 1080p, >= 1.2 Mbps -> 720p, >= 600 kbps -> 480p, else 360p.
 */
export function shortSideCapForBitrate(videoBitrateBps: number): number {
  if (videoBitrateBps >= 2_500_000) return 1080;
  if (videoBitrateBps >= 1_200_000) return 720;
  if (videoBitrateBps >= 600_000) return 480;
  return 360;
}

/**
 * Computes video bitrate, audio bitrate, and output dimensions for compression.
 */
export function planCompression(
  input: CompressionPlanInput
): CompressionPlanResult {
  const safeDuration =
    Number.isFinite(input.durationSec) && input.durationSec > 0
      ? input.durationSec
      : 1;
  const audioBitrateBps = resolvePlanAudioBitrate({
    audioAction: input.audioAction,
    sourceAudioBitrateBps: input.sourceAudioBitrateBps,
    sourceSizeBytes: input.sourceSizeBytes,
    durationSec: safeDuration,
  });

  if (input.mode === 'target') {
    const targetMB = Math.max(0.1, input.targetMB ?? 10);
    const targetBytes = Math.round(targetMB * BYTES_PER_DECIMAL_MB);

    if (input.sourceSizeBytes > 0 && input.sourceSizeBytes <= targetBytes) {
      return {
        status: 'already-under',
        targetBytes,
        targetMB,
      };
    }

    const budgetBits = targetBytes * 8 * TARGET_SAFETY_OVERHEAD;
    const audioBits = audioBitrateBps * safeDuration;
    const videoBitrateBps = (budgetBits - audioBits) / safeDuration;

    if (!Number.isFinite(videoBitrateBps) || videoBitrateBps < MIN_VIDEO_BITRATE_BPS) {
      const totalMinBps = MIN_VIDEO_BITRATE_BPS + audioBitrateBps;
      const maxDurationSec = budgetBits / totalMinBps;
      const maxDurationMinutes = Math.max(1, Math.round(maxDurationSec / 60));
      const formattedMB = Number.isInteger(targetMB)
        ? String(targetMB)
        : targetMB.toFixed(1).replace(/\.0$/, '');
      return {
        status: 'too-long',
        targetMB,
        maxDurationMinutes,
        message: `This video is too long to fit in ${formattedMB} MB. The longest that fits is about ${maxDurationMinutes} ${
          maxDurationMinutes === 1 ? 'minute' : 'minutes'
        }. Try a bigger size or trim it first.`,
      };
    }

    const roundedVideoBps = Math.round(videoBitrateBps);
    const maxShortSidePx = shortSideCapForBitrate(roundedVideoBps);
    const { width, height } = capDimensionsToShortSide(
      input.displayWidth,
      input.displayHeight,
      maxShortSidePx
    );

    return {
      status: 'ok',
      mode: 'target',
      targetBytes,
      videoBitrateBps: roundedVideoBps,
      audioBitrateBps,
      maxShortSidePx,
      width,
      height,
    };
  }

  // Quality mode: High = 70% (max 1080p), Medium = 45% (max 720p), Low = 25% (max 480p)
  const preset = input.quality ?? 'medium';
  const totalSourceBps =
    input.sourceSizeBytes > 0
      ? (input.sourceSizeBytes * 8) / safeDuration
      : 2_000_000;
  const fallbackSourceVideoBps = Math.max(
    MIN_VIDEO_BITRATE_BPS,
    totalSourceBps - audioBitrateBps
  );
  const srcVideoBps =
    input.sourceVideoBitrateBps != null &&
    Number.isFinite(input.sourceVideoBitrateBps) &&
    input.sourceVideoBitrateBps > 0
      ? input.sourceVideoBitrateBps
      : fallbackSourceVideoBps;

  const factor = preset === 'high' ? 0.7 : preset === 'medium' ? 0.45 : 0.25;
  const maxShortSidePx =
    preset === 'high' ? 1080 : preset === 'medium' ? 720 : 480;

  const videoBitrateBps = Math.max(
    MIN_VIDEO_BITRATE_BPS,
    Math.round(srcVideoBps * factor)
  );
  const { width, height } = capDimensionsToShortSide(
    input.displayWidth,
    input.displayHeight,
    maxShortSidePx
  );

  return {
    status: 'ok',
    mode: 'quality',
    targetBytes: null,
    videoBitrateBps,
    audioBitrateBps,
    maxShortSidePx,
    width,
    height,
  };
}
