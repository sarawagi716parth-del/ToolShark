# Media fixtures (video & audio)

Small test files for the Video & Audio tools. About 3 MB in total. These ARE committed to git (in `tests/e2e/fixtures/media/`).
Created by Claude on 2026-12-05 with ffmpeg (test pattern + sine tone, no real people or copyrighted content).

| File | Contents | Duration |
|---|---|---|
| `clip-720p.mp4` | H.264 1280×720 30 fps (with noise so it compresses realistically) + AAC 128 kbps stereo 48 kHz, fast-start | 6.0 s, 1,635,146 bytes |
| `clip.mov` | H.264 640×360 + AAC, MOV container | 3.0 s |
| `clip.mkv` | H.264 640×360 + AAC, Matroska container | 3.0 s |
| `clip.webm` | VP9 640×360 + Opus | 3.0 s |
| `clip-portrait.mp4` | `clip.mov` with a 90° display rotation, like a portrait phone video: stored 640×360, **displayed 360×640** | 3.0 s |
| `tone.wav` | 440 Hz sine, PCM 16-bit, 44.1 kHz stereo | 3.0 s |
| `tone.flac` | same, FLAC | 3.0 s |
| `tone.m4a` | same, AAC 128 kbps | 3.0 s |
| `tone.ogg` | same, Opus 96 kbps | 3.0 s |

Behaviour Claude measured with Mediabunny 1.66.5 in Google Chrome and Playwright Chromium on Linux (2026-12-05):
- `canEncodeVideo('avc')` true, `canEncodeVideo('vp9')` true, `canEncodeAudio('opus')` true, **`canEncodeAudio('aac')` false** (Chrome on Linux has no AAC encoder; Chrome on Windows/macOS/Android usually does), `canEncodeAudio('mp3')` false until `@mediabunny/mp3-encoder` is registered.
- `clip.mov` / `clip.mkv` to MP4 with no options: copied without re-encoding in about 20 to 50 ms, same size.
- `clip-720p.mp4` to MP4 with `video: { width: 854, bitrate: 400_000, codec: 'avc' }, audio: { bitrate: 64_000, codec: 'aac' }` on Linux: 301 KB, **audio track silently discarded** (`no_encodable_target_codec`). This is the trap the prompt guards against.
- `clip-720p.mp4` to MP3 (192 kbps, with the mp3 encoder registered): 145,728 bytes, 6.03 s.
- Trim 1 s to 3 s: duration 2.008 s, both with copy and with `forceTranscode`.
- `clip-portrait.mp4` with `video: { width: 180 }`: output 180×320 (stays portrait).
- `tone.wav` to M4A/AAC on Linux: conversion invalid (`no_encodable_target_codec`).
