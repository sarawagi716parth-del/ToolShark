import type { ConversionAudioOptions, ConversionVideoOptions } from 'mediabunny';
import {
  type AudioOutputFormatId,
  MediaConversionError,
  selectMp4AudioPlan,
} from './audioPlan';
import { ensureMp3Encoder, getMediaCapabilities } from './capabilities';
import type { CompressionQualityPreset } from './compressPlan';
import {
  type ConversionOutputContainer,
  type ConversionResultSummary,
  type GifJobResult,
  runConversion,
  runVideoCompressJob,
  runVideoToGifJob,
} from './convert';
import { mediaOutputFilename } from './naming';
import { probeMedia, type MediaProbeInfo } from './probe';

export type MediaWorkerOp =
  | {
      op: 'compress';
      file: File | Blob;
      fileName: string;
      mode: 'target' | 'quality';
      targetMB?: number;
      quality?: CompressionQualityPreset;
    }
  | {
      op: 'extractAudio';
      file: File | Blob;
      fileName: string;
      format: 'mp3' | 'm4a';
      bitrateKbps: 128 | 192 | 320;
    }
  | {
      op: 'convertVideo';
      file: File | Blob;
      fileName: string;
      targetFormat: 'mp4' | 'webm';
      mode: 'fast' | 'compatible';
    }
  | {
      op: 'trim';
      file: File | Blob;
      fileName: string;
      startSec: number;
      endSec: number;
      mode: 'fast' | 'exact';
    }
  | {
      op: 'toGif';
      file: File | Blob;
      fileName: string;
      startSec: number;
      lengthSec: number;
      fps: 5 | 10 | 15;
      width: 240 | 320 | 480;
    }
  | {
      op: 'convertAudio';
      file: File | Blob;
      fileName: string;
      format: AudioOutputFormatId;
      bitrateKbps: number;
    };

export type MediaProcessResult =
  | {
      op: 'conversion';
      bytes: Uint8Array;
      mimeType: string;
      outputName: string;
      durationSec: number;
      video: ConversionResultSummary['video'];
      audio: ConversionResultSummary['audio'];
      reEncodedVideo: boolean;
      reEncodedAudio: boolean;
      audioPlanLabel?: string;
      alreadyUnderTarget?: boolean;
      notice?: string;
    }
  | {
      op: 'gif';
      bytes: Uint8Array;
      mimeType: 'image/gif';
      outputName: string;
      width: number;
      height: number;
      frameCount: number;
      durationSec: number;
    };

function selectTrimmerTarget(
  probe: MediaProbeInfo,
  fileName: string,
  mode: 'fast' | 'exact',
  aacCapable: boolean
): { container: ConversionOutputContainer; ext: string } {
  const lower = fileName.toLowerCase();
  const containerLower = probe.container.toLowerCase();

  if (probe.video) {
    if (containerLower.includes('webm') || lower.endsWith('.webm')) {
      return { container: 'webm', ext: 'webm' };
    }
    return { container: 'mp4', ext: 'mp4' };
  }

  if (containerLower.includes('mp3') || lower.endsWith('.mp3')) {
    return { container: 'mp3', ext: 'mp3' };
  }
  if (containerLower.includes('wave') || containerLower.includes('wav') || lower.endsWith('.wav')) {
    return { container: 'wav', ext: 'wav' };
  }
  if (containerLower.includes('ogg') || lower.endsWith('.ogg')) {
    return { container: 'ogg', ext: 'ogg' };
  }
  if (
    lower.endsWith('.m4a') ||
    lower.endsWith('.aac') ||
    probe.audio?.codec === 'aac'
  ) {
    if (mode === 'fast' || aacCapable) {
      return { container: 'm4a', ext: 'm4a' };
    }
    return { container: 'mp3', ext: 'mp3' };
  }

  return { container: 'mp3', ext: 'mp3' };
}

/**
 * Executes any Video & Audio tool operation using Mediabunny (and gifenc for GIFs).
 */
export async function processMediaOp(
  op: MediaWorkerOp,
  onProgress?: (progress: number) => void,
  signal?: AbortSignal
): Promise<MediaProcessResult> {
  switch (op.op) {
    case 'compress': {
      const res = await runVideoCompressJob({
        file: op.file,
        mode: op.mode,
        targetMB: op.targetMB,
        quality: op.quality,
        onProgress,
        signal,
      });
      return {
        op: 'conversion',
        bytes: res.summary.bytes,
        mimeType: res.summary.mimeType,
        outputName: mediaOutputFilename(op.fileName, 'video-compressor', 'mp4'),
        durationSec: res.summary.durationSec,
        video: res.summary.video,
        audio: res.summary.audio,
        reEncodedVideo: res.summary.reEncodedVideo,
        reEncodedAudio: res.summary.reEncodedAudio,
        audioPlanLabel: res.audioPlanLabel,
        alreadyUnderTarget: res.alreadyUnderTarget,
        notice: res.notice,
      };
    }

    case 'extractAudio': {
      const probe = await probeMedia(op.file);
      if (!probe.audio) {
        throw new MediaConversionError(
          'This video has no sound to extract.',
          'missing_audio_track'
        );
      }

      const isM4aCopy = op.format === 'm4a';
      if (isM4aCopy && probe.audio.codec !== 'aac') {
        throw new MediaConversionError(
          'Lossless M4A copy is only available when the source audio is AAC.',
          'cannot_copy'
        );
      }

      if (!isM4aCopy) {
        await ensureMp3Encoder();
      }

      const summary = await runConversion({
        file: op.file,
        container: isM4aCopy ? 'm4a' : 'mp3',
        mp4FastStart: isM4aCopy ? 'in-memory' : undefined,
        video: { discard: true },
        audio: isM4aCopy
          ? undefined
          : { codec: 'mp3', bitrate: op.bitrateKbps * 1000 },
        expectations: {
          allowDiscardedVideo: Boolean(probe.video),
          requireAudio: true,
        },
        onProgress,
        signal,
      });

      return {
        op: 'conversion',
        bytes: summary.bytes,
        mimeType: isM4aCopy ? 'audio/mp4' : 'audio/mpeg',
        outputName: mediaOutputFilename(
          op.fileName,
          'video-to-mp3',
          isM4aCopy ? 'm4a' : 'mp3'
        ),
        durationSec: summary.durationSec,
        video: summary.video,
        audio: summary.audio,
        reEncodedVideo: summary.reEncodedVideo,
        reEncodedAudio: summary.reEncodedAudio,
      };
    }

    case 'convertVideo': {
      const [probe, caps] = await Promise.all([
        probeMedia(op.file),
        getMediaCapabilities(),
      ]);
      if (!probe.video && !probe.audio) {
        throw new MediaConversionError(
          'No video or audio tracks were found in this file.',
          'empty_input'
        );
      }

      const isMp4 = op.targetFormat === 'mp4';
      let videoOpts: ConversionVideoOptions | undefined;
      let audioOpts: ConversionAudioOptions | undefined;
      let audioPlanLabel: string | undefined;

      if (op.mode === 'compatible') {
        if (isMp4) {
          if (probe.video) {
            if (!caps.webCodecs || !caps.avc) {
              if (probe.video.codec !== 'avc') {
                throw new MediaConversionError(
                  "Your browser can't encode H.264 video.",
                  'no_avc_encoder'
                );
              }
            } else if (probe.video.codec !== 'avc') {
              videoOpts = { codec: 'avc', forceTranscode: true };
            }
          }
          const plan = selectMp4AudioPlan({
            hasAudio: Boolean(probe.audio),
            sourceAudioCodec: probe.audio?.codec ?? null,
            capabilities: caps,
          });
          audioPlanLabel = plan.label;
          if (plan.action === 'aac') {
            audioOpts = { codec: 'aac', bitrate: plan.bitrateBps };
          } else if (plan.action === 'mp3') {
            await ensureMp3Encoder();
            audioOpts = { codec: 'mp3', bitrate: plan.bitrateBps };
          }
        } else {
          // WebM Most compatible: VP9 + Opus
          if (probe.video) {
            if (!caps.webCodecs || !caps.vp9) {
              if (probe.video.codec !== 'vp9') {
                throw new MediaConversionError(
                  "Your browser can't encode VP9 video for WebM.",
                  'no_vp9_encoder'
                );
              }
            } else if (probe.video.codec !== 'vp9') {
              videoOpts = { codec: 'vp9', forceTranscode: true };
            }
          }
          if (probe.audio) {
            if (!caps.opus && probe.audio.codec !== 'opus') {
              throw new MediaConversionError(
                "Your browser can't encode Opus audio for WebM.",
                'no_opus_encoder'
              );
            }
            if (probe.audio.codec !== 'opus') {
              audioOpts = { codec: 'opus', bitrate: 128_000 };
              audioPlanLabel = 'Audio re-encoded to Opus (128 kbps)';
            } else {
              audioPlanLabel = 'Audio kept as is';
            }
          }
        }
      } else if (probe.audio) {
        audioPlanLabel = 'Audio kept as is when compatible';
      }

      const summary = await runConversion({
        file: op.file,
        container: isMp4 ? 'mp4' : 'webm',
        mp4FastStart: isMp4 ? 'in-memory' : undefined,
        video: videoOpts,
        audio: audioOpts,
        expectations: {
          requireVideo: Boolean(probe.video),
          requireAudio: Boolean(probe.audio),
        },
        onProgress,
        signal,
      });

      return {
        op: 'conversion',
        bytes: summary.bytes,
        mimeType: summary.mimeType,
        outputName: mediaOutputFilename(
          op.fileName,
          'video-converter',
          op.targetFormat
        ),
        durationSec: summary.durationSec,
        video: summary.video,
        audio: summary.audio,
        reEncodedVideo: summary.reEncodedVideo,
        reEncodedAudio: summary.reEncodedAudio,
        audioPlanLabel,
      };
    }

    case 'trim': {
      const [probe, caps] = await Promise.all([
        probeMedia(op.file),
        getMediaCapabilities(),
      ]);

      const { container, ext } = selectTrimmerTarget(
        probe,
        op.fileName,
        op.mode,
        caps.aac
      );

      let videoOpts: ConversionVideoOptions | undefined;
      let audioOpts: ConversionAudioOptions | undefined;
      let audioPlanLabel: string | undefined;

      if (op.mode === 'exact') {
        if (probe.video) {
          videoOpts = { forceTranscode: true };
        }
        if (container === 'mp4' && probe.audio) {
          const plan = selectMp4AudioPlan({
            hasAudio: true,
            sourceAudioCodec: probe.audio.codec,
            capabilities: caps,
          });
          audioPlanLabel = plan.label;
          if (plan.action === 'aac') {
            audioOpts = { codec: 'aac', bitrate: plan.bitrateBps };
          } else if (plan.action === 'mp3') {
            await ensureMp3Encoder();
            audioOpts = { codec: 'mp3', bitrate: plan.bitrateBps };
          }
        } else if (container === 'webm' && probe.audio) {
          audioOpts = { codec: 'opus', bitrate: 128_000, forceTranscode: true };
        } else if (container === 'mp3' && probe.audio) {
          await ensureMp3Encoder();
          audioOpts = { codec: 'mp3', bitrate: 192_000, forceTranscode: true };
        } else if (container === 'wav' && probe.audio) {
          audioOpts = { codec: 'pcm-s16', forceTranscode: true };
        } else if (container === 'ogg' && probe.audio) {
          audioOpts = { codec: 'opus', bitrate: 128_000, forceTranscode: true };
        } else if (container === 'm4a' && probe.audio) {
          audioOpts = { codec: 'aac', bitrate: 128_000, forceTranscode: true };
        }
      } else if (container === 'mp3' && probe.audio && probe.audio.codec !== 'mp3') {
        await ensureMp3Encoder();
        audioOpts = { codec: 'mp3', bitrate: 192_000 };
      } else if (container === 'ogg' && probe.audio && probe.audio.codec !== 'opus') {
        audioOpts = { codec: 'opus', bitrate: 128_000 };
      }

      const summary = await runConversion({
        file: op.file,
        container,
        mp4FastStart: container === 'mp4' || container === 'm4a' ? 'in-memory' : undefined,
        video: videoOpts,
        audio: audioOpts,
        trim: { start: op.startSec, end: op.endSec },
        expectations: {
          requireVideo: Boolean(probe.video),
          requireAudio: Boolean(probe.audio),
        },
        onProgress,
        signal,
      });

      return {
        op: 'conversion',
        bytes: summary.bytes,
        mimeType: summary.mimeType,
        outputName: mediaOutputFilename(op.fileName, 'video-trimmer', ext),
        durationSec: summary.durationSec,
        video: summary.video,
        audio: summary.audio,
        reEncodedVideo: summary.reEncodedVideo,
        reEncodedAudio: summary.reEncodedAudio,
        audioPlanLabel,
      };
    }

    case 'toGif': {
      const gifRes: GifJobResult = await runVideoToGifJob({
        file: op.file,
        startSec: op.startSec,
        lengthSec: op.lengthSec,
        fps: op.fps,
        width: op.width,
        onProgress,
        signal,
      });

      return {
        op: 'gif',
        bytes: gifRes.bytes,
        mimeType: 'image/gif',
        outputName: mediaOutputFilename(op.fileName, 'video-to-gif', 'gif'),
        width: gifRes.width,
        height: gifRes.height,
        frameCount: gifRes.frameCount,
        durationSec: gifRes.durationSec,
      };
    }

    case 'convertAudio': {
      const probe = await probeMedia(op.file);
      if (!probe.audio) {
        throw new MediaConversionError(
          'This file has no audio track to convert.',
          'missing_audio_track'
        );
      }

      let audioOpts: ConversionAudioOptions;
      if (op.format === 'mp3') {
        await ensureMp3Encoder();
        audioOpts = { codec: 'mp3', bitrate: op.bitrateKbps * 1000 };
      } else if (op.format === 'wav') {
        audioOpts = { codec: 'pcm-s16' };
      } else if (op.format === 'ogg') {
        audioOpts = { codec: 'opus', bitrate: op.bitrateKbps * 1000 };
      } else {
        audioOpts = { codec: 'aac', bitrate: op.bitrateKbps * 1000 };
      }

      const summary = await runConversion({
        file: op.file,
        container: op.format,
        mp4FastStart: op.format === 'm4a' ? 'in-memory' : undefined,
        video: probe.video ? { discard: true } : undefined,
        audio: audioOpts,
        expectations: {
          allowDiscardedVideo: Boolean(probe.video),
          requireAudio: true,
        },
        onProgress,
        signal,
      });

      return {
        op: 'conversion',
        bytes: summary.bytes,
        mimeType: summary.mimeType,
        outputName: mediaOutputFilename(op.fileName, 'audio-converter', op.format),
        durationSec: summary.durationSec,
        video: summary.video,
        audio: summary.audio,
        reEncodedVideo: false,
        reEncodedAudio: summary.reEncodedAudio,
      };
    }
  }
}
