import type {
  ConversionAudioOptions,
  ConversionOptions,
  ConversionVideoOptions,
  OutputFormat,
} from 'mediabunny';
import {
  type ConversionTrackExpectations,
  MediaConversionError,
  selectMp4AudioPlan,
  validateConversionResult,
} from './audioPlan';
import {
  ensureMp3Encoder,
  getMediaCapabilities,
  loadMediabunny,
} from './capabilities';
import { capDimensionsToShortSide, planCompression, type CompressionQualityPreset } from './compressPlan';
import { gifFrameTimestamps } from './time';
import {
  type MediaAudioInfo,
  type MediaVideoInfo,
  probeMedia,
} from './probe';

export type ConversionOutputContainer = 'mp4' | 'webm' | 'mp3' | 'wav' | 'ogg' | 'm4a' | 'mov' | 'mkv';

export interface ReEncodeDecisionInput {
  hasOutputVideo: boolean;
  hasOutputAudio: boolean;
  sourceVideoCodec: string | null;
  sourceAudioCodec: string | null;
  videoOptions?: ConversionVideoOptions;
  audioOptions?: ConversionAudioOptions;
  supportedVideoCodecs: string[];
  supportedAudioCodecs: string[];
  copyDisabled?: boolean;
}

/**
 * Determines whether output video and audio were re-encoded vs packet-copied
 * from the conversion options and container/input codec compatibility.
 */
export function inferReEncodedFlags(input: ReEncodeDecisionInput): {
  reEncodedVideo: boolean;
  reEncodedAudio: boolean;
} {
  let reEncodedVideo = false;
  if (input.hasOutputVideo) {
    const v = input.videoOptions;
    const requestedDifferentCodec =
      Boolean(v?.codec) &&
      input.sourceVideoCodec !== null &&
      v?.codec !== input.sourceVideoCodec;
    const unsupportedInOutput =
      input.sourceVideoCodec !== null &&
      !input.supportedVideoCodecs.includes(input.sourceVideoCodec);
    const hasVideoTransform = Boolean(
      v?.forceTranscode ||
        requestedDifferentCodec ||
        v?.width !== undefined ||
        v?.height !== undefined ||
        v?.bitrate !== undefined ||
        v?.quality !== undefined ||
        v?.frameRate !== undefined ||
        v?.keyFrameInterval !== undefined ||
        v?.crop !== undefined ||
        v?.rotate !== undefined ||
        v?.flip !== undefined ||
        input.copyDisabled ||
        unsupportedInOutput
    );
    reEncodedVideo = hasVideoTransform;
  }

  let reEncodedAudio = false;
  if (input.hasOutputAudio) {
    const a = input.audioOptions;
    const requestedDifferentCodec =
      Boolean(a?.codec) &&
      input.sourceAudioCodec !== null &&
      a?.codec !== input.sourceAudioCodec;
    const unsupportedInOutput =
      input.sourceAudioCodec !== null &&
      !input.supportedAudioCodecs.includes(input.sourceAudioCodec);
    const hasAudioTransform = Boolean(
      a?.forceTranscode ||
        requestedDifferentCodec ||
        a?.bitrate !== undefined ||
        a?.quality !== undefined ||
        a?.numberOfChannels !== undefined ||
        a?.sampleRate !== undefined ||
        a?.sampleFormat !== undefined ||
        input.copyDisabled ||
        unsupportedInOutput
    );
    reEncodedAudio = hasAudioTransform;
  }

  return { reEncodedVideo, reEncodedAudio };
}

export interface RunConversionParams {
  file: Blob;
  container: ConversionOutputContainer;
  mp4FastStart?: false | 'in-memory' | 'reserve' | 'fragmented';
  video?: ConversionVideoOptions;
  audio?: ConversionAudioOptions;
  trim?: { start?: number; end?: number };
  expectations?: ConversionTrackExpectations;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

export interface ConversionResultSummary {
  bytes: Uint8Array;
  mimeType: string;
  durationSec: number;
  video: MediaVideoInfo | null;
  audio: MediaAudioInfo | null;
  reEncodedVideo: boolean;
  reEncodedAudio: boolean;
}

function createOutputFormat(
  mb: Awaited<ReturnType<typeof loadMediabunny>>,
  container: ConversionOutputContainer,
  mp4FastStart?: false | 'in-memory' | 'reserve' | 'fragmented'
): { format: OutputFormat; mimeType: string } {
  switch (container) {
    case 'mp4':
      return {
        format: new mb.Mp4OutputFormat(
          mp4FastStart !== undefined ? { fastStart: mp4FastStart } : undefined
        ),
        mimeType: 'video/mp4',
      };
    case 'm4a':
      return {
        format: new mb.Mp4OutputFormat({ fastStart: mp4FastStart ?? 'in-memory' }),
        mimeType: 'audio/mp4',
      };
    case 'mov':
      return {
        format: new mb.MovOutputFormat(
          mp4FastStart !== undefined ? { fastStart: mp4FastStart } : undefined
        ),
        mimeType: 'video/quicktime',
      };
    case 'webm':
      return { format: new mb.WebMOutputFormat(), mimeType: 'video/webm' };
    case 'mkv':
      return { format: new mb.MkvOutputFormat(), mimeType: 'video/x-matroska' };
    case 'mp3':
      return { format: new mb.Mp3OutputFormat(), mimeType: 'audio/mpeg' };
    case 'wav':
      return { format: new mb.WavOutputFormat(), mimeType: 'audio/wav' };
    case 'ogg':
      return { format: new mb.OggOutputFormat(), mimeType: 'audio/ogg' };
  }
}

async function readOutputSummary(
  mb: Awaited<ReturnType<typeof loadMediabunny>>,
  bytes: Uint8Array
): Promise<{
  durationSec: number;
  video: MediaVideoInfo | null;
  audio: MediaAudioInfo | null;
}> {
  const input = new mb.Input({
    formats: mb.ALL_FORMATS,
    source: new mb.BufferSource(bytes),
  });
  try {
    const [durationSec, vTrack, aTrack] = await Promise.all([
      input.computeDuration(),
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ]);

    const video: MediaVideoInfo | null = vTrack
      ? {
          codec: await vTrack.getCodec(),
          displayWidth: await vTrack.getDisplayWidth(),
          displayHeight: await vTrack.getDisplayHeight(),
          rotation: await vTrack.getRotation(),
          bitrateBps: null,
          frameRate: null,
        }
      : null;

    const audio: MediaAudioInfo | null = aTrack
      ? {
          codec: await aTrack.getCodec(),
          channels: await aTrack.getNumberOfChannels(),
          sampleRate: await aTrack.getSampleRate(),
          bitrateBps: null,
        }
      : null;

    return {
      durationSec: Number.isFinite(durationSec) ? durationSec : 0,
      video,
      audio,
    };
  } finally {
    input.dispose();
  }
}

/**
 * Shared safe conversion runner: initializes Conversion, refuses silent track drops,
 * reports progress, supports cancellation, and reads back verified output metadata.
 */
export async function runConversion(
  params: RunConversionParams
): Promise<ConversionResultSummary> {
  if (params.signal?.aborted) {
    throw new MediaConversionError('Conversion canceled.', 'canceled');
  }

  const mb = await loadMediabunny();
  if (params.container === 'mp3' || params.audio?.codec === 'mp3') {
    await ensureMp3Encoder();
  }

  const input = new mb.Input({
    formats: mb.ALL_FORMATS,
    source: new mb.BlobSource(params.file),
  });

  let cancelRequested = false;
  let conversion: Awaited<ReturnType<typeof mb.Conversion.init>> | null = null;

  const onAbort = () => {
    cancelRequested = true;
    if (conversion) {
      void conversion.cancel();
    }
  };
  params.signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const [sourceVideoTrack, sourceAudioTrack] = await Promise.all([
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ]);
    const sourceVideoCodec = sourceVideoTrack ? await sourceVideoTrack.getCodec() : null;
    const sourceAudioCodec = sourceAudioTrack ? await sourceAudioTrack.getCodec() : null;

    const target = new mb.BufferTarget();
    const { format, mimeType } = createOutputFormat(
      mb,
      params.container,
      params.mp4FastStart
    );
    const output = new mb.Output({ format, target });

    const convOptions: ConversionOptions = {
      input,
      output,
      video: params.video,
      audio: params.audio,
      trim: params.trim,
      showWarnings: false,
    };

    conversion = await mb.Conversion.init(convOptions);
    if (cancelRequested || params.signal?.aborted) {
      await conversion.cancel();
      throw new MediaConversionError('Conversion canceled.', 'canceled');
    }

    validateConversionResult(conversion, params.expectations);

    const hasOutputVideo = conversion.utilizedTracks.some((t) => t.type === 'video');
    const hasOutputAudio = conversion.utilizedTracks.some((t) => t.type === 'audio');

    conversion.onProgress = (progress) => {
      const clamped = Math.max(0, Math.min(1, progress));
      params.onProgress?.(clamped);
    };

    await conversion.execute();

    if (cancelRequested || params.signal?.aborted) {
      throw new MediaConversionError('Conversion canceled.', 'canceled');
    }

    const buffer = target.buffer;
    if (!buffer) {
      throw new MediaConversionError('Conversion produced an empty file.', 'empty_output');
    }
    const bytes = new Uint8Array(buffer);
    const outInfo = await readOutputSummary(mb, bytes);

    const { reEncodedVideo, reEncodedAudio } = inferReEncodedFlags({
      hasOutputVideo,
      hasOutputAudio,
      sourceVideoCodec,
      sourceAudioCodec,
      videoOptions: params.video,
      audioOptions: params.audio,
      supportedVideoCodecs: format.getSupportedVideoCodecs(),
      supportedAudioCodecs: format.getSupportedAudioCodecs(),
    });

    return {
      bytes,
      mimeType,
      durationSec: outInfo.durationSec,
      video: outInfo.video,
      audio: outInfo.audio,
      reEncodedVideo,
      reEncodedAudio,
    };
  } catch (err) {
    if (err instanceof MediaConversionError) {
      throw err;
    }
    if (err instanceof mb.ConversionCanceledError || cancelRequested || params.signal?.aborted) {
      throw new MediaConversionError('Conversion canceled.', 'canceled');
    }
    if (err instanceof Error) {
      throw new MediaConversionError(err.message, 'conversion_error');
    }
    throw new MediaConversionError('Media conversion failed.', 'conversion_error');
  } finally {
    params.signal?.removeEventListener('abort', onAbort);
    input.dispose();
  }
}

export interface VideoCompressJobOptions {
  file: Blob;
  mode: 'target' | 'quality';
  targetMB?: number;
  quality?: CompressionQualityPreset;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

export interface VideoCompressJobResult {
  summary: ConversionResultSummary;
  audioPlanLabel: string;
  alreadyUnderTarget: boolean;
  notice?: string;
}

export async function runVideoCompressJob(
  opts: VideoCompressJobOptions
): Promise<VideoCompressJobResult> {
  const [probe, capabilities] = await Promise.all([
    probeMedia(opts.file),
    getMediaCapabilities(),
  ]);

  if (!capabilities.webCodecs || !capabilities.avc) {
    throw new MediaConversionError(
      "Your browser can't encode H.264 video on this device. Please use Chrome, Edge, or Safari on a Mac.",
      'no_avc_encoder'
    );
  }
  if (!probe.video) {
    throw new MediaConversionError(
      'This file does not contain a video track to compress.',
      'missing_video_track'
    );
  }

  const audioPlan = selectMp4AudioPlan({
    hasAudio: Boolean(probe.audio),
    sourceAudioCodec: probe.audio?.codec ?? null,
    capabilities,
  });

  if (audioPlan.action === 'mp3') {
    await ensureMp3Encoder();
  }

  const plan = planCompression({
    sourceSizeBytes: probe.sizeBytes,
    durationSec: probe.durationSec,
    displayWidth: probe.video.displayWidth,
    displayHeight: probe.video.displayHeight,
    mode: opts.mode,
    targetMB: opts.targetMB,
    quality: opts.quality,
    audioAction: audioPlan.action,
    sourceAudioBitrateBps: probe.audio?.bitrateBps,
    sourceVideoBitrateBps: probe.video.bitrateBps,
  });

  if (plan.status === 'already-under') {
    const raw = new Uint8Array(await opts.file.arrayBuffer());
    return {
      summary: {
        bytes: raw,
        mimeType: 'video/mp4',
        durationSec: probe.durationSec,
        video: probe.video,
        audio: probe.audio,
        reEncodedVideo: false,
        reEncodedAudio: false,
      },
      audioPlanLabel: audioPlan.label,
      alreadyUnderTarget: true,
      notice: `Already under ${plan.targetMB} MB.`,
    };
  }

  if (plan.status === 'too-long') {
    throw new MediaConversionError(plan.message, 'target_too_small');
  }

  const buildAudioOpts = (): ConversionAudioOptions | undefined => {
    if (audioPlan.action === 'aac') {
      return { codec: 'aac', bitrate: 96_000 };
    }
    if (audioPlan.action === 'mp3') {
      return { codec: 'mp3', bitrate: 128_000 };
    }
    return undefined;
  };

  const runAttempt = (videoBitrate: number, progressOffset: number, progressScale: number) => {
    const dims = capDimensionsToShortSide(
      probe.video!.displayWidth,
      probe.video!.displayHeight,
      plan.maxShortSidePx
    );
    return runConversion({
      file: opts.file,
      container: 'mp4',
      mp4FastStart: 'in-memory',
      video: {
        codec: 'avc',
        bitrate: videoBitrate,
        width: dims.width,
        height: dims.height,
        fit: 'contain',
        forceTranscode: true,
      },
      audio: buildAudioOpts(),
      expectations: {
        requireVideo: true,
        requireAudio: Boolean(probe.audio),
      },
      onProgress: (p) => opts.onProgress?.(progressOffset + p * progressScale),
      signal: opts.signal,
    });
  };

  let summary = await runAttempt(plan.videoBitrateBps, 0, 1);
  let notice: string | undefined;

  if (plan.targetBytes !== null && summary.bytes.length > plan.targetBytes) {
    if (opts.signal?.aborted) {
      throw new MediaConversionError('Conversion canceled.', 'canceled');
    }
    const retryBitrate = Math.max(
      150_000,
      Math.round(plan.videoBitrateBps * (plan.targetBytes / summary.bytes.length) * 0.9)
    );
    summary = await runAttempt(retryBitrate, 0, 1);

    if (summary.bytes.length > plan.targetBytes) {
      const actualMB = (summary.bytes.length / 1_000_000).toFixed(1).replace(/\.0$/, '');
      const targetStr = Number.isInteger(opts.targetMB ?? 10)
        ? String(opts.targetMB ?? 10)
        : (opts.targetMB ?? 10).toFixed(1).replace(/\.0$/, '');
      notice = `Got ${actualMB} MB, a bit over ${targetStr} MB. Try a smaller target.`;
    }
  }

  return {
    summary,
    audioPlanLabel: audioPlan.label,
    alreadyUnderTarget: false,
    notice,
  };
}

export interface GifJobOptions {
  file: Blob;
  startSec: number;
  lengthSec: number;
  fps: number;
  width: number;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

export interface GifJobResult {
  bytes: Uint8Array;
  width: number;
  height: number;
  frameCount: number;
  durationSec: number;
}

/**
 * Decodes evenly spaced video frames via Mediabunny CanvasSink and encodes an animated GIF via gifenc.
 */
export async function runVideoToGifJob(opts: GifJobOptions): Promise<GifJobResult> {
  if (opts.signal?.aborted) {
    throw new MediaConversionError('Conversion canceled.', 'canceled');
  }

  const [mb, gifenc] = await Promise.all([
    loadMediabunny(),
    import('gifenc'),
  ]);

  const input = new mb.Input({
    formats: mb.ALL_FORMATS,
    source: new mb.BlobSource(opts.file),
  });

  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) {
      throw new MediaConversionError(
        'This file does not contain a video track.',
        'missing_video_track'
      );
    }

    const canDecode = await videoTrack.canDecode();
    if (!canDecode) {
      throw new MediaConversionError(
        "This file uses a format your browser can't read (common with old AVI files using Xvid/DivX)",
        'undecodable_source_codec'
      );
    }

    const [dispW, dispH, totalDuration] = await Promise.all([
      videoTrack.getDisplayWidth(),
      videoTrack.getDisplayHeight(),
      input.computeDuration(),
    ]);

    const safeStart = Math.max(0, Math.min(opts.startSec, Math.max(0, totalDuration - 0.1)));
    const safeLength = Math.max(
      0.1,
      Math.min(15, opts.lengthSec, Math.max(0.1, totalDuration - safeStart))
    );

    const outWidth = Math.max(2, Math.round(Math.min(opts.width, dispW) / 2) * 2);
    const outHeight = Math.max(
      2,
      Math.round(((dispH * outWidth) / dispW) / 2) * 2
    );

    const timestamps = gifFrameTimestamps(safeStart, safeLength, opts.fps);
    if (timestamps.length === 0) {
      throw new MediaConversionError('No frames selected for GIF.', 'no_frames');
    }

    const sink = new mb.CanvasSink(videoTrack, {
      width: outWidth,
      height: outHeight,
      fit: 'fill',
    });

    const scratchCanvas =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(outWidth, outHeight)
        : Object.assign(document.createElement('canvas'), {
            width: outWidth,
            height: outHeight,
          });
    const ctx = scratchCanvas.getContext('2d', {
      willReadFrequently: true,
    }) as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
    if (!ctx) {
      throw new MediaConversionError('2D canvas is unavailable for GIF encoding.', 'no_canvas');
    }

    const encoder = gifenc.GIFEncoder();
    const delayMs = Math.round(1000 / opts.fps);
    let encodedCount = 0;

    for await (const wrapped of sink.canvasesAtTimestamps(timestamps)) {
      if (opts.signal?.aborted) {
        throw new MediaConversionError('Conversion canceled.', 'canceled');
      }
      if (!wrapped) continue;

      ctx.clearRect(0, 0, outWidth, outHeight);
      ctx.drawImage(wrapped.canvas as CanvasImageSource, 0, 0, outWidth, outHeight);
      const imageData = ctx.getImageData(0, 0, outWidth, outHeight);
      const palette = gifenc.quantize(imageData.data, 256);
      const indexed = gifenc.applyPalette(imageData.data, palette);

      encoder.writeFrame(indexed, outWidth, outHeight, {
        palette,
        delay: delayMs,
        repeat: 0,
      });

      encodedCount += 1;
      opts.onProgress?.(Math.min(0.99, encodedCount / timestamps.length));
    }

    if (encodedCount === 0) {
      throw new MediaConversionError('Could not decode any video frames.', 'no_frames');
    }

    encoder.finish();
    const bytes = new Uint8Array(encoder.bytes());
    opts.onProgress?.(1);

    return {
      bytes,
      width: outWidth,
      height: outHeight,
      frameCount: encodedCount,
      durationSec: encodedCount / opts.fps,
    };
  } finally {
    input.dispose();
  }
}
