import { outputFilename, renameWithExtension } from '../shared/files';

export type MediaToolId =
  | 'video-compressor'
  | 'video-to-mp3'
  | 'video-converter'
  | 'video-trimmer'
  | 'video-to-gif'
  | 'audio-converter';

/**
 * Generates consistent download filenames for all Video & Audio tools.
 */
export function mediaOutputFilename(
  originalName: string,
  tool: MediaToolId,
  targetExt: string
): string {
  const safeName = originalName.trim() || 'media';
  const cleanExt = targetExt.trim().replace(/^\.+/, '').toLowerCase() || 'mp4';

  switch (tool) {
    case 'video-compressor':
      return outputFilename(safeName, 'compressed', cleanExt);
    case 'video-trimmer':
      return outputFilename(safeName, 'trimmed', cleanExt);
    case 'video-to-mp3':
    case 'video-converter':
    case 'video-to-gif':
    case 'audio-converter':
      return renameWithExtension(safeName, cleanExt);
  }
}

/**
 * Formats seconds as a compact human-readable duration label.
 */
export function formatDurationCompact(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0.0 s';
  if (seconds < 60) return `${seconds.toFixed(1)} s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  if (mins < 60) return `${mins}m ${String(rem).padStart(2, '0')}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${String(remMins).padStart(2, '0')}m`;
}

/**
 * Maps internal codec tokens into clean user-facing labels.
 */
export function formatCodecName(codec: string | null | undefined): string {
  if (!codec) return 'Unknown';
  switch (codec.toLowerCase()) {
    case 'avc':
      return 'H.264';
    case 'hevc':
      return 'H.265 / HEVC';
    case 'vp9':
      return 'VP9';
    case 'vp8':
      return 'VP8';
    case 'av1':
      return 'AV1';
    case 'aac':
      return 'AAC';
    case 'mp3':
      return 'MP3';
    case 'opus':
      return 'Opus';
    case 'vorbis':
      return 'Vorbis';
    case 'flac':
      return 'FLAC';
    default:
      if (codec.toLowerCase().startsWith('pcm-')) {
        return codec.toUpperCase();
      }
      return codec.toUpperCase();
  }
}
