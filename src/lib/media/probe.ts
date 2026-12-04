import { formatBytes } from '../shared/files';
import { MediaConversionError } from './audioPlan';
import { loadMediabunny } from './capabilities';
import { formatCodecName, formatDurationCompact } from './naming';

export interface MediaVideoInfo {
  codec: string | null;
  displayWidth: number;
  displayHeight: number;
  rotation: number;
  bitrateBps: number | null;
  frameRate: number | null;
}

export interface MediaAudioInfo {
  codec: string | null;
  channels: number;
  sampleRate: number;
  bitrateBps: number | null;
}

export interface MediaProbeInfo {
  sizeBytes: number;
  durationSec: number;
  container: string;
  video: MediaVideoInfo | null;
  audio: MediaAudioInfo | null;
}

function formatChannelLabel(channels: number): string {
  if (channels === 1) return 'mono';
  if (channels === 2) return 'stereo';
  return `${channels} ch`;
}

/**
 * Builds a plain-language summary line for a probed media file.
 */
export function formatMediaSummary(info: MediaProbeInfo): string {
  const parts: string[] = [formatDurationCompact(info.durationSec)];

  if (info.video) {
    parts.push(`${info.video.displayWidth} × ${info.video.displayHeight}`);
    const codecLabel = info.video.codec ? `${formatCodecName(info.video.codec)} video` : 'Video';
    parts.push(codecLabel);
  }

  if (info.audio) {
    const audioCodec = info.audio.codec ? `${formatCodecName(info.audio.codec)} audio` : 'Audio';
    parts.push(`${audioCodec}, ${formatChannelLabel(info.audio.channels)}`);
  }

  parts.push(formatBytes(info.sizeBytes));
  return parts.join(' · ');
}

/**
 * Probes container, duration, and primary video/audio tracks lazily via Mediabunny.
 */
export async function probeMedia(file: File | Blob): Promise<MediaProbeInfo> {
  const mb = await loadMediabunny();
  const input = new mb.Input({
    formats: mb.ALL_FORMATS,
    source: new mb.BlobSource(file),
  });

  try {
    const readable = await input.canRead().catch(() => false);
    if (!readable) {
      throw new MediaConversionError(
        "This file doesn't look like a supported video or audio file.",
        'unreadable_input'
      );
    }

    const [format, durationSec, videoTrack, audioTrack] = await Promise.all([
      input.getFormat(),
      input.computeDuration(),
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ]);

    let video: MediaVideoInfo | null = null;
    if (videoTrack) {
      const [codec, displayWidth, displayHeight, rotation, packetStats] =
        await Promise.all([
          videoTrack.getCodec(),
          videoTrack.getDisplayWidth(),
          videoTrack.getDisplayHeight(),
          videoTrack.getRotation(),
          videoTrack.computePacketStats(120).catch(() => null),
        ]);
      video = {
        codec,
        displayWidth,
        displayHeight,
        rotation,
        bitrateBps:
          packetStats && Number.isFinite(packetStats.averageBitrate)
            ? Math.round(packetStats.averageBitrate)
            : null,
        frameRate:
          packetStats && Number.isFinite(packetStats.averagePacketRate)
            ? Math.round(packetStats.averagePacketRate * 100) / 100
            : null,
      };
    }

    let audio: MediaAudioInfo | null = null;
    if (audioTrack) {
      const [codec, channels, sampleRate, packetStats] = await Promise.all([
        audioTrack.getCodec(),
        audioTrack.getNumberOfChannels(),
        audioTrack.getSampleRate(),
        audioTrack.computePacketStats(120).catch(() => null),
      ]);
      audio = {
        codec,
        channels,
        sampleRate,
        bitrateBps:
          packetStats && Number.isFinite(packetStats.averageBitrate)
            ? Math.round(packetStats.averageBitrate)
            : null,
      };
    }

    return {
      sizeBytes: file.size,
      durationSec: Number.isFinite(durationSec) ? durationSec : 0,
      container: format.name,
      video,
      audio,
    };
  } finally {
    input.dispose();
  }
}
