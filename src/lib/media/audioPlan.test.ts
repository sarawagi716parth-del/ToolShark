import { describe, expect, it } from 'vitest';
import {
  MediaConversionError,
  mapDiscardReasonMessage,
  selectAudioConverterFormats,
  selectMp4AudioPlan,
  validateConversionResult,
} from './audioPlan';

describe('selectMp4AudioPlan', () => {
  it('re-encodes to AAC 96 kbps when AAC encoding is supported', () => {
    const plan = selectMp4AudioPlan({
      hasAudio: true,
      sourceAudioCodec: 'opus',
      capabilities: { aac: true },
    });
    expect(plan).toEqual({
      action: 'aac',
      bitrateBps: 96_000,
      label: 'Audio re-encoded to AAC (96 kbps)',
    });
  });

  it('copies source audio when AAC encoder is absent and source codec fits in MP4', () => {
    for (const codec of ['aac', 'mp3', 'opus', 'flac', 'vorbis']) {
      const plan = selectMp4AudioPlan({
        hasAudio: true,
        sourceAudioCodec: codec,
        capabilities: { aac: false },
      });
      expect(plan.action, codec).toBe('copy');
      expect(plan.label).toBe('Audio kept as is');
    }
  });

  it('falls back to MP3 128 kbps when AAC encoder is absent and source audio cannot go in MP4', () => {
    const plan = selectMp4AudioPlan({
      hasAudio: true,
      sourceAudioCodec: 'pcm-u8',
      capabilities: { aac: false },
    });
    expect(plan).toEqual({
      action: 'mp3',
      bitrateBps: 128_000,
      label: 'Audio re-encoded to MP3 (128 kbps)',
    });
  });

  it('returns none when source has no audio track', () => {
    const plan = selectMp4AudioPlan({
      hasAudio: false,
      sourceAudioCodec: null,
      capabilities: { aac: true },
    });
    expect(plan.action).toBe('none');
    expect(plan.bitrateBps).toBe(0);
  });
});

describe('selectAudioConverterFormats', () => {
  it('disables M4A with clear explanation when AAC encoding is unavailable', () => {
    const formats = selectAudioConverterFormats({
      webCodecs: true,
      aac: false,
      opus: true,
      mp3: true,
    });
    const mp3 = formats.find((f) => f.id === 'mp3');
    const wav = formats.find((f) => f.id === 'wav');
    const ogg = formats.find((f) => f.id === 'ogg');
    const m4a = formats.find((f) => f.id === 'm4a');

    expect(mp3?.enabled).toBe(true);
    expect(wav?.enabled).toBe(true);
    expect(ogg?.enabled).toBe(true);
    expect(m4a?.enabled).toBe(false);
    expect(m4a?.disabledReason).toBe(
      "Your browser can't create M4A/AAC files. MP3 works everywhere."
    );
  });

  it('enables M4A and disables OGG when AAC works and Opus is unsupported', () => {
    const formats = selectAudioConverterFormats({
      webCodecs: true,
      aac: true,
      opus: false,
      mp3: true,
    });
    expect(formats.find((f) => f.id === 'm4a')?.enabled).toBe(true);
    expect(formats.find((f) => f.id === 'ogg')?.enabled).toBe(false);
  });
});

describe('validateConversionResult with fake conversion objects', () => {
  it('refuses conversion when an expected audio track is silently discarded', () => {
    const fakeConversion = {
      isValid: true, // Mimics Mediabunny returning isValid=true while dropping audio!
      utilizedTracks: [{ type: 'video' }],
      discardedTracks: [
        {
          track: { type: 'audio' },
          reason: 'no_encodable_target_codec',
        },
      ],
    };

    expect(() => validateConversionResult(fakeConversion)).toThrow(
      MediaConversionError
    );

    try {
      validateConversionResult(fakeConversion);
    } catch (err) {
      expect(err).toBeInstanceOf(MediaConversionError);
      const mediaErr = err as MediaConversionError;
      expect(mediaErr.userMessage).toBe(
        "Your browser can't create that audio format"
      );
      expect(mediaErr.reasonCode).toBe('no_encodable_target_codec');
    }
  });

  it('maps undecodable_source_codec to the friendly AVI/Xvid message', () => {
    const msg = mapDiscardReasonMessage('undecodable_source_codec', 'video');
    expect(msg).toContain("can't read");
    expect(msg).toContain('Xvid/DivX');
  });

  it('allows discarded video when tool explicitly discards video (e.g. video-to-mp3)', () => {
    const fakeConversion = {
      isValid: true,
      utilizedTracks: [{ type: 'audio' }],
      discardedTracks: [
        { track: { type: 'video' }, reason: 'discarded_by_user' },
      ],
    };
    expect(() =>
      validateConversionResult(fakeConversion, {
        allowDiscardedVideo: true,
        requireAudio: true,
      })
    ).not.toThrow();
  });

  it('rejects conversions with missing required audio', () => {
    expect(() =>
      validateConversionResult(
        { isValid: true, utilizedTracks: [], discardedTracks: [] },
        { requireAudio: true }
      )
    ).toThrow(/no sound to extract/i);
  });
});
