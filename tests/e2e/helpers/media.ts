import { ALL_FORMATS, BufferSource, Input } from 'mediabunny';

export interface InspectedMedia {
  durationSec: number;
  container: string;
  video: {
    codec: string | null;
    displayWidth: number;
    displayHeight: number;
    rotation: number;
  } | null;
  audio: {
    codec: string | null;
    channels: number;
    sampleRate: number;
  } | null;
}

/**
 * Inspects an output media buffer in Node using Mediabunny.
 */
export async function inspectMediaBuffer(
  bytes: Uint8Array
): Promise<InspectedMedia> {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BufferSource(bytes),
  });

  try {
    const [format, durationSec, videoTrack, audioTrack] = await Promise.all([
      input.getFormat(),
      input.computeDuration(),
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ]);

    let video: InspectedMedia['video'] = null;
    if (videoTrack) {
      const [codec, displayWidth, displayHeight, rotation] = await Promise.all([
        videoTrack.getCodec(),
        videoTrack.getDisplayWidth(),
        videoTrack.getDisplayHeight(),
        videoTrack.getRotation(),
      ]);
      video = {
        codec,
        displayWidth,
        displayHeight,
        rotation,
      };
    }

    let audio: InspectedMedia['audio'] = null;
    if (audioTrack) {
      const codec = await audioTrack.getCodec();
      audio = {
        codec,
        channels: audioTrack.numberOfChannels,
        sampleRate: audioTrack.sampleRate,
      };
    }

    return {
      durationSec,
      container: format.name,
      video,
      audio,
    };
  } finally {
    input.dispose();
  }
}

export interface ParsedGifMeta {
  signature: string;
  width: number;
  height: number;
  frameCount: number;
}

/**
 * Parses a GIF binary header, logical dimensions, and image descriptor count without external tools.
 */
export function parseGifMeta(bytes: Uint8Array): ParsedGifMeta {
  if (bytes.length < 14) {
    throw new Error('GIF buffer is too short.');
  }
  const signature = String.fromCharCode(...bytes.slice(0, 6));
  if (signature !== 'GIF89a' && signature !== 'GIF87a') {
    throw new Error(`Unexpected GIF signature: "${signature}"`);
  }

  const width = bytes[6] | (bytes[7] << 8);
  const height = bytes[8] | (bytes[9] << 8);
  const packed = bytes[10];

  let pos = 13;
  if (packed & 0x80) {
    const gctCount = 1 << ((packed & 0x07) + 1);
    pos += gctCount * 3;
  }

  const skipSubBlocks = () => {
    while (pos < bytes.length) {
      const size = bytes[pos++];
      if (size === 0) break;
      pos += size;
    }
  };

  let frameCount = 0;
  while (pos < bytes.length) {
    const blockId = bytes[pos++];
    if (blockId === 0x3b) {
      // GIF Trailer
      break;
    }
    if (blockId === 0x21) {
      // Extension block
      pos += 1; // label
      skipSubBlocks();
      continue;
    }
    if (blockId === 0x2c) {
      // Image Descriptor
      frameCount += 1;
      const lctPacked = bytes[pos + 8];
      pos += 9;
      if (lctPacked & 0x80) {
        const lctCount = 1 << ((lctPacked & 0x07) + 1);
        pos += lctCount * 3;
      }
      pos += 1; // LZW minimum code size
      skipSubBlocks();
      continue;
    }
    break;
  }

  return {
    signature,
    width,
    height,
    frameCount,
  };
}
