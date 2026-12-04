export interface MediaCapabilities {
  webCodecs: boolean;
  avc: boolean;
  vp9: boolean;
  aac: boolean;
  opus: boolean;
  mp3: boolean;
}

export type Mp4AudioPlanAction = 'none' | 'aac' | 'copy' | 'mp3';

export interface Mp4AudioPlan {
  action: Mp4AudioPlanAction;
  bitrateBps: number;
  label: string;
}

const MP4_HOLDABLE_AUDIO_CODECS = new Set([
  'aac',
  'mp3',
  'opus',
  'flac',
  'vorbis',
  'ac3',
  'eac3',
  'dts',
  'pcm-s16',
  'pcm-s16be',
  'pcm-s24',
  'pcm-s24be',
  'pcm-s32',
  'pcm-s32be',
  'pcm-f32',
  'pcm-f32be',
]);

/**
 * Chooses the MP4 audio plan without ever silently dropping an audio track.
 */
export function selectMp4AudioPlan(params: {
  hasAudio: boolean;
  sourceAudioCodec: string | null;
  capabilities: Pick<MediaCapabilities, 'aac'>;
}): Mp4AudioPlan {
  const { hasAudio, sourceAudioCodec, capabilities } = params;
  if (!hasAudio) {
    return {
      action: 'none',
      bitrateBps: 0,
      label: 'No audio track',
    };
  }

  if (capabilities.aac) {
    return {
      action: 'aac',
      bitrateBps: 96_000,
      label: 'Audio re-encoded to AAC (96 kbps)',
    };
  }

  const normalized = sourceAudioCodec?.trim().toLowerCase() ?? '';
  if (normalized && MP4_HOLDABLE_AUDIO_CODECS.has(normalized)) {
    return {
      action: 'copy',
      bitrateBps: 0,
      label: 'Audio kept as is',
    };
  }

  return {
    action: 'mp3',
    bitrateBps: 128_000,
    label: 'Audio re-encoded to MP3 (128 kbps)',
  };
}

export type AudioOutputFormatId = 'mp3' | 'wav' | 'ogg' | 'm4a';

export interface AudioFormatAvailability {
  id: AudioOutputFormatId;
  label: string;
  extension: string;
  enabled: boolean;
  disabledReason?: string;
}

/**
 * Returns supported audio conversion output options based on browser encoder capabilities.
 */
export function selectAudioConverterFormats(
  capabilities: Pick<MediaCapabilities, 'webCodecs' | 'aac' | 'opus' | 'mp3'>
): AudioFormatAvailability[] {
  const canUseMp3 = capabilities.mp3 || capabilities.webCodecs || typeof WebAssembly !== 'undefined';

  return [
    {
      id: 'mp3',
      label: 'MP3 (works everywhere)',
      extension: 'mp3',
      enabled: canUseMp3,
      disabledReason: canUseMp3
        ? undefined
        : 'MP3 encoding requires WebAssembly support in your browser.',
    },
    {
      id: 'wav',
      label: 'WAV (16-bit PCM, lossless)',
      extension: 'wav',
      enabled: true,
    },
    {
      id: 'ogg',
      label: 'OGG (Opus)',
      extension: 'ogg',
      enabled: capabilities.opus,
      disabledReason: capabilities.opus
        ? undefined
        : "Your browser doesn't support Opus encoding for OGG files.",
    },
    {
      id: 'm4a',
      label: 'M4A (AAC)',
      extension: 'm4a',
      enabled: capabilities.aac,
      disabledReason: capabilities.aac
        ? undefined
        : "Your browser can't create M4A/AAC files. MP3 works everywhere.",
    },
  ];
}

export class MediaConversionError extends Error {
  readonly userMessage: string;
  readonly reasonCode?: string;

  constructor(userMessage: string, reasonCode?: string) {
    super(reasonCode ? `${userMessage} (${reasonCode})` : userMessage);
    this.name = 'MediaConversionError';
    this.userMessage = userMessage;
    this.reasonCode = reasonCode;
  }
}

export interface FakeDiscardedTrackLike {
  track: {
    type: string;
  };
  reason: string;
}

export interface FakeConversionLike {
  isValid: boolean;
  utilizedTracks: Array<{ type: string }>;
  discardedTracks: FakeDiscardedTrackLike[];
}

export interface ConversionTrackExpectations {
  allowDiscardedVideo?: boolean;
  allowDiscardedAudio?: boolean;
  requireVideo?: boolean;
  requireAudio?: boolean;
}

/**
 * Maps Mediabunny discard reasons into clear, plain user messages.
 */
export function mapDiscardReasonMessage(
  reason: string,
  trackType?: string
): string {
  const trackLabel =
    trackType === 'video' ? 'video' : trackType === 'audio' ? 'audio' : 'audio/video';

  switch (reason) {
    case 'no_encodable_target_codec':
      return `Your browser can't create that ${trackLabel} format`;
    case 'undecodable_source_codec':
      return "This file uses a format your browser can't read (common with old AVI files using Xvid/DivX)";
    case 'unknown_source_codec':
      return `This file contains an unrecognized ${trackLabel} codec that your browser can't read`;
    case 'cannot_copy':
      return `The ${trackLabel} track couldn't be copied directly into this container. Try re-encoding instead.`;
    case 'max_track_count_of_type_reached':
    case 'max_track_count_reached':
      return `The chosen output format doesn't support another ${trackLabel} track`;
    case 'unknown_maximum_packet_count':
      return 'Live or indeterminate stream lengths cannot be converted directly.';
    case 'discarded_by_user':
      return `The ${trackLabel} track was excluded.`;
    default:
      return `Your browser couldn't convert the ${trackLabel} track in this file`;
  }
}

/**
 * Validates that Mediabunny did not silently drop any track the tool expects.
 * Throws MediaConversionError before execute() runs if any unexpected discard or invalid state exists.
 */
export function validateConversionResult(
  conversion: FakeConversionLike,
  expectations: ConversionTrackExpectations = {}
): void {
  const {
    allowDiscardedVideo = false,
    allowDiscardedAudio = false,
    requireVideo = false,
    requireAudio = false,
  } = expectations;

  for (const entry of conversion.discardedTracks) {
    if (entry.reason === 'discarded_by_user') {
      continue;
    }
    if (entry.track.type === 'video' && allowDiscardedVideo) {
      continue;
    }
    if (entry.track.type === 'audio' && allowDiscardedAudio) {
      continue;
    }
    throw new MediaConversionError(
      mapDiscardReasonMessage(entry.reason, entry.track.type),
      entry.reason
    );
  }

  if (!conversion.isValid) {
    const firstNonUser = conversion.discardedTracks.find(
      (entry) => entry.reason !== 'discarded_by_user'
    );
    if (firstNonUser) {
      throw new MediaConversionError(
        mapDiscardReasonMessage(firstNonUser.reason, firstNonUser.track.type),
        firstNonUser.reason
      );
    }
    throw new MediaConversionError(
      'This file cannot be converted with the chosen settings.',
      'invalid_conversion'
    );
  }

  if (requireVideo && !conversion.utilizedTracks.some((t) => t.type === 'video')) {
    throw new MediaConversionError(
      'This file has no usable video track.',
      'missing_video_track'
    );
  }

  if (requireAudio && !conversion.utilizedTracks.some((t) => t.type === 'audio')) {
    throw new MediaConversionError(
      'This file has no sound to extract.',
      'missing_audio_track'
    );
  }
}
