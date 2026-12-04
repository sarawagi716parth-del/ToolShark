import { describe, expect, it } from 'vitest';
import { inferReEncodedFlags } from './convert';

describe('inferReEncodedFlags', () => {
  it('marks MOV H.264 + AAC to MP4 with no options as copied (not re-encoded)', () => {
    const flags = inferReEncodedFlags({
      hasOutputVideo: true,
      hasOutputAudio: true,
      sourceVideoCodec: 'avc',
      sourceAudioCodec: 'aac',
      supportedVideoCodecs: ['avc', 'hevc', 'vp9', 'av1', 'vp8'],
      supportedAudioCodecs: ['aac', 'opus', 'mp3', 'flac'],
    });
    expect(flags).toEqual({ reEncodedVideo: false, reEncodedAudio: false });
  });

  it('marks WebM VP9+Opus to MP4 Most compatible as re-encoded video and audio when AAC requested', () => {
    const flags = inferReEncodedFlags({
      hasOutputVideo: true,
      hasOutputAudio: true,
      sourceVideoCodec: 'vp9',
      sourceAudioCodec: 'opus',
      videoOptions: { codec: 'avc', forceTranscode: true },
      audioOptions: { codec: 'aac', bitrate: 96_000 },
      supportedVideoCodecs: ['avc', 'vp9'],
      supportedAudioCodecs: ['aac', 'opus', 'mp3'],
    });
    expect(flags).toEqual({ reEncodedVideo: true, reEncodedAudio: true });
  });

  it('marks video-only or discarded tracks cleanly', () => {
    const audioOnlyFlags = inferReEncodedFlags({
      hasOutputVideo: false,
      hasOutputAudio: true,
      sourceVideoCodec: 'avc',
      sourceAudioCodec: 'aac',
      supportedVideoCodecs: [],
      supportedAudioCodecs: ['aac', 'mp3'],
    });
    expect(audioOnlyFlags).toEqual({
      reEncodedVideo: false,
      reEncodedAudio: false,
    });

    const forceVideoOnlyFlags = inferReEncodedFlags({
      hasOutputVideo: true,
      hasOutputAudio: true,
      sourceVideoCodec: 'avc',
      sourceAudioCodec: 'aac',
      videoOptions: { forceTranscode: true },
      supportedVideoCodecs: ['avc'],
      supportedAudioCodecs: ['aac', 'mp3'],
    });
    expect(forceVideoOnlyFlags).toEqual({
      reEncodedVideo: true,
      reEncodedAudio: false,
    });
  });
});
