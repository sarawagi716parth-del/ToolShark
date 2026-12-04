import { download, openPage, readFixture, upload } from './helpers/files';
import { inspectMediaBuffer, parseGifMeta } from './helpers/media';
import { expect, test } from './helpers/test';

test('Video compressor meets 0.5 MB target on clip-720p.mp4 with H.264 and audio', async ({
  page,
}) => {
  await openPage(page, '/video/video-compressor/');
  await upload(page, 'media/clip-720p.mp4');

  await page.getByLabel('Custom target size').fill('0.5');
  await page.getByRole('button', { name: 'Compress video' }).click();

  const dlBtn = page.getByRole('button', { name: /^Download / });
  await expect(dlBtn).toBeVisible({ timeout: 60_000 });

  await expect(page.locator('main')).toContainText(
    /Audio (re-encoded to AAC|kept as is|re-encoded to MP3)/i
  );

  const dl = await download(page, /^Download /);
  expect(dl.filename).toMatch(/\.mp4$/);
  expect(dl.bytes.length).toBeLessThanOrEqual(500_000);

  const info = await inspectMediaBuffer(dl.bytes);
  expect(info.video?.codec).toBe('avc');
  expect(info.audio).not.toBeNull();
  expect(['aac', 'mp3']).toContain(info.audio?.codec);
});

test('Video compressor Quality Low preserves portrait orientation on clip-portrait.mp4', async ({
  page,
}) => {
  await openPage(page, '/video/video-compressor/');
  await upload(page, 'media/clip-portrait.mp4');

  await page.getByRole('radio', { name: 'Quality preset' }).click();
  await page.getByRole('radio', { name: /Low/i }).click();
  await page.getByRole('button', { name: 'Compress video' }).click();

  const dlBtn = page.getByRole('button', { name: /^Download / });
  await expect(dlBtn).toBeVisible({ timeout: 60_000 });

  const original = await readFixture('media/clip-portrait.mp4');
  const dl = await download(page, /^Download /);
  expect(dl.bytes.length).toBeLessThan(original.length);

  const info = await inspectMediaBuffer(dl.bytes);
  expect(info.video).not.toBeNull();
  expect(info.video!.displayHeight).toBeGreaterThan(info.video!.displayWidth);
});

test('Video compressor leaves files under target size untouched on clip.mov', async ({
  page,
}) => {
  await openPage(page, '/video/video-compressor/');
  await upload(page, 'media/clip.mov');

  await page.getByRole('button', { name: 'Discord (10 MB)' }).click();
  await page.getByRole('button', { name: 'Compress video' }).click();

  await expect(page.locator('main')).toContainText('Already under 10 MB', {
    timeout: 30_000,
  });

  const dl = await download(page, /^Download /);
  const original = await readFixture('media/clip.mov');
  expect(Buffer.compare(dl.bytes, original)).toBe(0);
});

test('Video to MP3 extracts MP3 audio and M4A lossless AAC copy on clip-720p.mp4', async ({
  page,
}) => {
  await openPage(page, '/video/video-to-mp3/');
  await upload(page, 'media/clip-720p.mp4');

  const m4aRadio = page.getByRole('radio', {
    name: /M4A \(no quality loss, fastest\)/i,
  });
  await expect(m4aRadio).toBeVisible();

  await page.getByRole('button', { name: 'Extract MP3' }).click();
  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });

  const mp3Dl = await download(page, /^Download /);
  expect(mp3Dl.filename).toMatch(/\.mp3$/);
  const mp3Info = await inspectMediaBuffer(mp3Dl.bytes);
  expect(mp3Info.video).toBeNull();
  expect(mp3Info.audio?.codec).toBe('mp3');
  expect(Math.abs(mp3Info.durationSec - 6)).toBeLessThanOrEqual(0.2);

  await m4aRadio.click();
  await page.getByRole('button', { name: 'Extract M4A' }).click();
  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });

  const m4aDl = await download(page, /^Download /);
  expect(m4aDl.filename).toMatch(/\.m4a$/);
  const m4aInfo = await inspectMediaBuffer(m4aDl.bytes);
  expect(m4aInfo.video).toBeNull();
  expect(m4aInfo.audio?.codec).toBe('aac');
});

test('Video converter remuxes clip.mov Fast to MP4 and converts clip.webm Most compatible', async ({
  page,
}) => {
  await openPage(page, '/video/video-converter/');
  await upload(page, 'media/clip.mov');

  await page.getByRole('radio', { name: 'MP4' }).click();
  await page.getByRole('radio', { name: /Fast \(keep quality\)/i }).click();
  await page.getByRole('button', { name: 'Convert to MP4' }).click();

  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.locator('main')).toContainText(
    /Converted without re-encoding/i
  );

  const movSrc = await readFixture('media/clip.mov');
  const fastDl = await download(page, /^Download /);
  expect(fastDl.filename).toMatch(/\.mp4$/);
  const diffRatio =
    Math.abs(fastDl.bytes.length - movSrc.length) / movSrc.length;
  expect(diffRatio).toBeLessThanOrEqual(0.05);

  const fastInfo = await inspectMediaBuffer(fastDl.bytes);
  expect(fastInfo.video?.codec).toBe('avc');
  expect(fastInfo.audio?.codec).toBe('aac');

  // Now test WebM -> MP4 Most compatible
  await upload(page, 'media/clip.webm');
  await page.getByRole('radio', { name: 'Most compatible' }).click();
  await page.getByRole('button', { name: 'Convert to MP4' }).click();

  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });

  const compatDl = await download(page, /^Download /);
  const compatInfo = await inspectMediaBuffer(compatDl.bytes);
  expect(compatInfo.video?.codec).toBe('avc');
  expect(compatInfo.audio).not.toBeNull();
});

test('Video trimmer cuts clip-720p.mp4 Exact from 0:01.0 to 0:03.0 with audio', async ({
  page,
}) => {
  await openPage(page, '/video/video-trimmer/');
  await upload(page, 'media/clip-720p.mp4');

  await page.getByLabel('Start time (mm:ss.s)').fill('0:01.0');
  await page.getByLabel('End time (mm:ss.s)').fill('0:03.0');
  await page.getByRole('radio', { name: /Exact/i }).click();
  await page.getByRole('button', { name: 'Trim clip' }).click();

  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });

  const dl = await download(page, /^Download /);
  const info = await inspectMediaBuffer(dl.bytes);
  expect(Math.abs(info.durationSec - 2.0)).toBeLessThanOrEqual(0.15);
  expect(info.video).not.toBeNull();
  expect(info.audio).not.toBeNull();
});

test('Video to GIF converts clip.webm (0s, 2s, 10 fps, 320 px) into a 20-frame looping GIF89a', async ({
  page,
}) => {
  await openPage(page, '/video/video-to-gif/');
  await upload(page, 'media/clip.webm');

  await page.getByLabel('Start time (mm:ss.s or seconds)').fill('0');
  await page.getByLabel('Length').fill('2');
  await page.getByRole('radio', { name: '10 fps' }).click();
  await page.getByRole('radio', { name: '320 px' }).click();
  await page.getByRole('button', { name: 'Create GIF' }).click();

  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });

  const dl = await download(page, /^Download /);
  expect(dl.filename).toMatch(/\.gif$/);
  const meta = parseGifMeta(dl.bytes);
  expect(meta.signature).toBe('GIF89a');
  expect(meta.width).toBe(320);
  expect(meta.height).toBe(180);
  expect(meta.frameCount).toBe(20);
});

test('Audio converter exports FLAC->MP3, M4A->WAV, WAV->OGG and reports M4A browser capability', async ({
  page,
}) => {
  await openPage(page, '/video/audio-converter/');

  // Check M4A capability UI when AAC encoding is unsupported
  await upload(page, 'media/tone.flac');
  const m4aRadio = page.getByRole('radio', { name: /M4A/i });
  const aacDisabled = await m4aRadio.isDisabled();
  if (aacDisabled) {
    await expect(page.locator('main')).toContainText(
      "Your browser can't create M4A/AAC files. MP3 works everywhere."
    );
  }

  // FLAC -> MP3
  await page.getByRole('radio', { name: /MP3/i }).click();
  await page.getByRole('button', { name: 'Convert to MP3' }).click();
  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });
  const mp3Dl = await download(page, /^Download /);
  const mp3Info = await inspectMediaBuffer(mp3Dl.bytes);
  expect(mp3Info.audio?.codec).toBe('mp3');
  expect(Math.abs(mp3Info.durationSec - 3.0)).toBeLessThanOrEqual(0.15);

  // M4A -> WAV
  await upload(page, 'media/tone.m4a');
  await page.getByRole('radio', { name: /WAV/i }).click();
  await page.getByRole('button', { name: 'Convert to WAV' }).click();
  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });
  const wavDl = await download(page, /^Download /);
  const wavInfo = await inspectMediaBuffer(wavDl.bytes);
  expect(wavInfo.audio?.codec).toMatch(/^pcm/);

  // WAV -> OGG (Opus)
  await upload(page, 'media/tone.wav');
  await page.getByRole('radio', { name: /OGG/i }).click();
  await page.getByRole('button', { name: 'Convert to OGG' }).click();
  await expect(page.getByRole('button', { name: /^Download / })).toBeVisible({
    timeout: 60_000,
  });
  const oggDl = await download(page, /^Download /);
  const oggInfo = await inspectMediaBuffer(oggDl.bytes);
  expect(oggInfo.audio?.codec).toBe('opus');
});

test('Video compressor cancels cleanly mid-conversion without errors', async ({
  page,
}) => {
  await openPage(page, '/video/video-compressor/');
  await upload(page, 'media/clip-720p.mp4');

  await page.getByLabel('Custom target size').fill('0.5');
  await page.getByRole('button', { name: 'Compress video' }).click();

  const cancelBtn = page.getByRole('button', { name: 'Cancel' });
  await expect(cancelBtn).toBeVisible({ timeout: 10_000 });
  await cancelBtn.click();

  await expect(page.locator('main')).toContainText(/Conversion canceled/i, {
    timeout: 15_000,
  });
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Compress video' })
  ).toBeEnabled();
});
