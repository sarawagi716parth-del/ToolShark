import { download, openPage, readFixture, upload } from './helpers/files';
import { jpegSize, hasExifApp1 } from './helpers/images';
import { containsText, imageXObjects, pageCount, pageSizes } from './helpers/pdf';
import { expect, test } from './helpers/test';
import { unzip } from './helpers/zip';

test('Image compressor compresses photo-gps.jpg under 50 KB without EXIF', async ({
  page,
}) => {
  await openPage(page, '/image/image-compressor/');
  await page.getByRole('button', { name: '50 KB', exact: true }).click();
  await upload(page, 'photo-gps.jpg');

  const dl = await download(page, 'Download');
  expect(dl.bytes.length).toBeLessThanOrEqual(50_000);
  const dims = jpegSize(dl.bytes);
  expect(dims.width).toBeGreaterThan(0);
  expect(hasExifApp1(dl.bytes)).toBe(false);
});

test('EXIF remover keeps photo-exif6-gps.jpg upright at 600x800 without EXIF', async ({
  page,
}) => {
  await openPage(page, '/image/exif-remover/');
  await upload(page, 'photo-exif6-gps.jpg');

  const dl = await download(page, 'Download');
  expect(jpegSize(dl.bytes)).toEqual({ width: 600, height: 800 });
  expect(hasExifApp1(dl.bytes)).toBe(false);
});

test('Merge PDF combines 10 pages cleanly and strips secret metadata', async ({
  page,
}) => {
  await openPage(page, '/pdf/merge-pdf/');
  await upload(page, ['text.pdf', 'signtest.pdf']);
  await page.getByRole('button', { name: 'Merge PDFs' }).click();

  const dl = await download(page, 'Download toolshark-merged.pdf');
  expect(await pageCount(dl.bytes)).toBe(10);
  expect(containsText(dl.bytes, 'Jane Secret')).toBe(false);
});

test('PDF to JPG converts 2 selected pages cleanly', async ({ page }) => {
  await openPage(page, '/pdf/pdf-to-jpg/');
  await upload(page, 'text.pdf');
  await expect(page.locator('main')).toContainText('5 pages');

  await page.getByRole('radio', { name: 'Custom range' }).click();
  await page.getByLabel('Page range').fill('1-2');

  const convertBtn = page.getByRole('button', { name: 'Convert to images' });
  await expect(convertBtn).toBeEnabled();
  await convertBtn.click();

  const dl = await download(page, 'Download all (2 ZIP)');
  const entries = unzip(dl.bytes);
  expect(entries).toHaveLength(2);
  for (const entry of entries) {
    expect(jpegSize(entry.bytes)).toEqual({ width: 1240, height: 1754 });
  }
});

test('JPG to PDF creates portrait page without EXIF from photo-exif6-gps.jpg', async ({
  page,
}) => {
  await openPage(page, '/pdf/jpg-to-pdf/');
  await upload(page, 'photo-exif6-gps.jpg');
  const createBtn = page.getByRole('button', { name: 'Create PDF' });
  await expect(createBtn).toBeEnabled();
  await createBtn.click();

  const dl = await download(page, 'Download toolshark-images.pdf');
  expect(await pageCount(dl.bytes)).toBe(1);
  const sizes = await pageSizes(dl.bytes);
  expect(sizes[0].height).toBeGreaterThan(sizes[0].width);
  expect(containsText(dl.bytes, 'TestPhone')).toBe(false);
});

test('Compress PDF handles special-small.pdf cleanly across engines', async ({
  page,
}) => {
  const inputBytes = await readFixture('special-small.pdf');
  const beforeImages = await imageXObjects(inputBytes);

  await openPage(page, '/pdf/compress-pdf/');
  await upload(page, 'special-small.pdf');
  await page.getByRole('button', { name: 'Compress PDF' }).click();

  await expect(page.locator('main')).toContainText('colour-key transparency');
  await expect(page.locator('main')).toContainText('2 images re-compressed');

  const dl = await download(page, /^Download special-small-compressed\.pdf$/);
  expect(dl.bytes.length).toBeLessThan(inputBytes.length);

  const afterImages = await imageXObjects(dl.bytes);
  const byNameBefore = new Map(beforeImages.map((img) => [img.name, img]));
  const byNameAfter = new Map(afterImages.map((img) => [img.name, img]));

  expect(byNameAfter.get('/I1')?.width).toBe(400);
  expect(byNameAfter.get('/I1')?.height).toBe(300);
  expect(byNameAfter.get('/I2')?.sha256).toBe(byNameBefore.get('/I2')?.sha256);
  expect(byNameAfter.get('/I3')?.sha256).toBe(byNameBefore.get('/I3')?.sha256);
  expect(byNameAfter.get('/I4')?.hasSMask).toBe(true);
});

test('JSON formatter handles large numbers and syntax error position across engines', async ({
  page,
}) => {
  await openPage(page, '/developer/json-formatter/');

  const input = page.getByLabel('JSON input');
  await input.fill('{"id":12345678901234567890,"b":[1,2]}');
  await expect(page.getByLabel('Formatted output')).toHaveValue(
    /12345678901234567890/
  );

  await input.fill('{"a":1,}');
  await expect(page.getByRole('alert')).toContainText('line 1, column 8');
});
