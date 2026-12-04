import { download, openPage, upload } from './helpers/files';
import { endsAtEoi, hasExifApp1, jpegSize } from './helpers/images';
import { containsText } from './helpers/pdf';
import { expect, test } from './helpers/test';

test('Image compressor compresses photo-gps.jpg under 50 KB without EXIF', async ({
  page,
}) => {
  await openPage(page, '/image/image-compressor/');

  await page.getByRole('button', { name: '50 KB', exact: true }).click();
  await upload(page, 'photo-gps.jpg');

  const dl = await download(page, 'Download');
  expect(dl.filename).toMatch(/-50kb\.jpg$/);
  expect(dl.bytes.length).toBeLessThanOrEqual(50_000);

  const dims = jpegSize(dl.bytes);
  expect(dims.width).toBeGreaterThan(0);
  expect(dims.height).toBeGreaterThan(0);
  expect(hasExifApp1(dl.bytes)).toBe(false);
});

test('Image resizer applies Exam form photo preset and 50 KB limit', async ({
  page,
}) => {
  await openPage(page, '/image/image-resizer/');

  await page.getByRole('radio', { name: 'Presets' }).click();
  await page
    .getByLabel('Preset size')
    .selectOption({ label: 'Exam form photo (200 x 230 px)' });
  await page.getByLabel('Max file size (optional)').fill('50');

  await upload(page, 'photo-gps.jpg');

  const dl = await download(page, 'Download');
  expect(dl.bytes.length).toBeLessThanOrEqual(50_000);
  expect(jpegSize(dl.bytes)).toEqual({ width: 200, height: 230 });
});

test('EXIF remover strips trailing motion-photo data and shows extra data note', async ({
  page,
}) => {
  await openPage(page, '/image/exif-remover/');

  await upload(page, 'motion-photo.jpg');

  const dl = await download(page, 'Download');
  expect(hasExifApp1(dl.bytes)).toBe(false);
  expect(endsAtEoi(dl.bytes)).toBe(true);
  expect(containsText(dl.bytes, 'xyz+28.6000')).toBe(false);
  await expect(page.locator('main')).toContainText(/extra data/i);
});

test('EXIF remover keeps orientation-6 photo upright without EXIF', async ({
  page,
}) => {
  await openPage(page, '/image/exif-remover/');

  await upload(page, 'photo-exif6-gps.jpg');

  const dl = await download(page, 'Download');
  expect(jpegSize(dl.bytes)).toEqual({ width: 600, height: 800 });
  expect(hasExifApp1(dl.bytes)).toBe(false);
});

test('HEIC to JPG converts sample.heic to 640x480 JPEG', async ({ page }) => {
  await openPage(page, '/image/heic-to-jpg/');

  await upload(page, 'sample.heic');

  const dl = await download(page, 'Download');
  expect(dl.filename.toLowerCase()).toMatch(/\.jpg$/);
  expect(jpegSize(dl.bytes)).toEqual({ width: 640, height: 480 });
});

test('Image converter converts transparent PNG to 400x400 JPEG', async ({
  page,
}) => {
  await openPage(page, '/image/image-converter/');

  await page.getByLabel('Output format').selectOption('image/jpeg');
  await upload(page, 'logo-alpha.png');

  const dl = await download(page, 'Download');
  expect(dl.filename.toLowerCase()).toMatch(/\.jpg$/);
  expect(jpegSize(dl.bytes)).toEqual({ width: 400, height: 400 });
});
