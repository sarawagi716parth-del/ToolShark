import type { MediaCapabilities } from './audioPlan';

let mp3EncoderPromise: Promise<void> | null = null;

/**
 * Lazily imports Mediabunny so it is never included in initial page script payloads.
 */
export async function loadMediabunny() {
  return import('mediabunny');
}

/**
 * Registers the LGPL LAME WASM MP3 encoder lazily only when MP3 output is needed.
 */
export async function ensureMp3Encoder(): Promise<void> {
  const mb = await loadMediabunny();
  if (await mb.canEncodeAudio('mp3')) {
    return;
  }
  if (!mp3EncoderPromise) {
    mp3EncoderPromise = import('@mediabunny/mp3-encoder')
      .then(({ registerMp3Encoder }) => {
        registerMp3Encoder();
      })
      .catch((err) => {
        mp3EncoderPromise = null;
        throw err;
      });
  }
  await mp3EncoderPromise;
}

/**
 * Detects browser WebCodecs and codec encoding capabilities.
 * Does not load the lazy MP3 encoder automatically; `mp3` reflects current availability.
 */
export async function getMediaCapabilities(): Promise<MediaCapabilities> {
  const webCodecs =
    typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined';

  if (!webCodecs) {
    return {
      webCodecs: false,
      avc: false,
      vp9: false,
      aac: false,
      opus: false,
      mp3: false,
    };
  }

  const mb = await loadMediabunny();

  const [avc, vp9, aac, opus, mp3] = await Promise.all([
    mb.canEncodeVideo('avc').catch(() => false),
    mb.canEncodeVideo('vp9').catch(() => false),
    mb.canEncodeAudio('aac').catch(() => false),
    mb.canEncodeAudio('opus').catch(() => false),
    mb.canEncodeAudio('mp3').catch(() => false),
  ]);

  return {
    webCodecs: true,
    avc,
    vp9,
    aac,
    opus,
    mp3,
  };
}
