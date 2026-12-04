import { describe, expect, it } from 'vitest';
import {
  formatCodecName,
  formatDurationCompact,
  mediaOutputFilename,
} from './naming';

describe('mediaOutputFilename', () => {
  it('formats output names per tool convention across all 6 video & audio tools', () => {
    expect(mediaOutputFilename('clip.mov', 'video-compressor', 'mp4')).toBe(
      'clip-compressed.mp4'
    );
    expect(mediaOutputFilename('holiday.video.mp4', 'video-to-mp3', 'mp3')).toBe(
      'holiday.video.mp3'
    );
    expect(mediaOutputFilename('clip-720p.mp4', 'video-to-mp3', 'm4a')).toBe(
      'clip-720p.m4a'
    );
    expect(mediaOutputFilename('clip.mov', 'video-converter', 'mp4')).toBe(
      'clip.mp4'
    );
    expect(mediaOutputFilename('clip.mov', 'video-converter', 'webm')).toBe(
      'clip.webm'
    );
    expect(mediaOutputFilename('clip-720p.mp4', 'video-trimmer', 'mp4')).toBe(
      'clip-720p-trimmed.mp4'
    );
    expect(mediaOutputFilename('clip.webm', 'video-to-gif', 'gif')).toBe(
      'clip.gif'
    );
    expect(mediaOutputFilename('tone.flac', 'audio-converter', 'mp3')).toBe(
      'tone.mp3'
    );
    expect(mediaOutputFilename('tone.m4a', 'audio-converter', 'wav')).toBe(
      'tone.wav'
    );
    expect(mediaOutputFilename('tone.wav', 'audio-converter', 'ogg')).toBe(
      'tone.ogg'
    );
  });

  it('handles extensionless or blank names safely', () => {
    expect(mediaOutputFilename('recording', 'audio-converter', '.mp3')).toBe(
      'recording.mp3'
    );
    expect(mediaOutputFilename('   ', 'video-compressor', 'mp4')).toBe(
      'media-compressed.mp4'
    );
  });
});

describe('media formatting helpers', () => {
  it('formats compact durations and friendly codec names', () => {
    expect(formatDurationCompact(6)).toBe('6.0 s');
    expect(formatDurationCompact(95)).toBe('1m 35s');
    expect(formatDurationCompact(-1)).toBe('0.0 s');
    expect(formatCodecName('avc')).toBe('H.264');
    expect(formatCodecName('aac')).toBe('AAC');
    expect(formatCodecName('pcm-s16')).toBe('PCM-S16');
  });
});
