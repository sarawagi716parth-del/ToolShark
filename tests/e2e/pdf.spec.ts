import { download, openPage, readFixture, upload } from './helpers/files';
import { hasExifApp1, jpegSize } from './helpers/images';
import {
  containsText,
  embeddedImageStreams,
  imageXObjects,
  pageCount,
  pageSizes,
  rotations,
} from './helpers/pdf';
import { expect, test } from './helpers/test';
import { unzip } from './helpers/zip';

test('Merge PDF combines page sizes in order and strips secret metadata', async ({
  page,
}) => {
  await openPage(page, '/pdf/merge-pdf/');

  await upload(page, ['text.pdf', 'signtest.pdf']);
  await page.getByRole('button', { name: 'Merge PDFs' }).click();

  const dl = await download(page, 'Download toolshark-merged.pdf');
  expect(await pageCount(dl.bytes)).toBe(10);

  const sizes = await pageSizes(dl.bytes);
  expect(sizes).toHaveLength(10);
  for (let i = 0; i < 5; i += 1) {
    expect(sizes[i].width).toBeCloseTo(595.28, 0);
    expect(sizes[i].height).toBeCloseTo(841.89, 0);
  }
  for (let i = 5; i < 10; i += 1) {
    expect(sizes[i].width).toBeCloseTo(612, 0);
    expect(sizes[i].height).toBeCloseTo(842, 0);
  }

  expect(containsText(dl.bytes, 'Jane Secret')).toBe(false);
});

test('Split PDF exports every page into a 5-PDF ZIP', async ({ page }) => {
  await openPage(page, '/pdf/split-pdf/');

  await upload(page, 'text.pdf');
  const splitMode = page.getByLabel('Split mode');
  await splitMode.selectOption('single');
  await expect(splitMode).toHaveValue('single');

  const splitBtn = page.getByRole('button', { name: 'Split PDF' });
  await expect(splitBtn).toBeEnabled();
  await splitBtn.click();

  const dl = await download(page, 'Download all (5 ZIP)');
  const entries = unzip(dl.bytes);
  expect(entries).toHaveLength(5);

  for (const entry of entries) {
    expect(entry.name.toLowerCase()).toMatch(/\.pdf$/);
    expect(await pageCount(entry.bytes)).toBe(1);
  }
});

test('Rotate PDF rotates all pages to 90 degrees and strips secret metadata', async ({
  page,
}) => {
  await openPage(page, '/pdf/rotate-pdf/');

  await upload(page, 'text.pdf');

  const rotateAllRight = page.getByRole('button', { name: 'Rotate all right' });
  await expect(rotateAllRight).toBeVisible();
  await rotateAllRight.click();

  await page.getByRole('button', { name: 'Apply & save PDF' }).click();
  const dl = await download(page, /^Download text-rotated\.pdf$/);

  const rots = await rotations(dl.bytes);
  expect(rots).toEqual([90, 90, 90, 90, 90]);
  expect(containsText(dl.bytes, 'Jane Secret')).toBe(false);
  expect(containsText(dl.bytes, 'SecretTool')).toBe(false);
});

test('JPG to PDF keeps EXIF-6 photo upright portrait and strips EXIF', async ({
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

  const streams = await embeddedImageStreams(dl.bytes);
  expect(streams.length).toBeGreaterThan(0);
  for (const stream of streams) {
    expect(hasExifApp1(stream.bytes)).toBe(false);
  }
});

test('PDF to JPG converts 5 pages at 150 DPI to 1240x1754 JPEGs', async ({
  page,
}) => {
  await openPage(page, '/pdf/pdf-to-jpg/');

  await upload(page, 'text.pdf');
  const convertBtn = page.getByRole('button', { name: 'Convert to images' });
  await expect(convertBtn).toBeEnabled();
  await convertBtn.click();

  const dl = await download(page, 'Download all (5 ZIP)');
  const entries = unzip(dl.bytes);
  expect(entries).toHaveLength(5);

  for (const entry of entries) {
    expect(entry.name.toLowerCase()).toMatch(/\.jpg$/);
    expect(jpegSize(entry.bytes)).toEqual({ width: 1240, height: 1754 });
  }
});

test('Compress PDF preserves CMYK, SMask, colour-key skip, and upright EXIF-6 on special-small.pdf', async ({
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

  const i1After = byNameAfter.get('/I1');
  const i2Before = byNameBefore.get('/I2');
  const i2After = byNameAfter.get('/I2');
  const i3Before = byNameBefore.get('/I3');
  const i3After = byNameAfter.get('/I3');
  const i4After = byNameAfter.get('/I4');

  expect(i1After).toBeDefined();
  expect(i1After?.width).toBe(400);
  expect(i1After?.height).toBe(300);

  expect(i2Before).toBeDefined();
  expect(i2After?.sha256).toBe(i2Before?.sha256);

  expect(i3Before).toBeDefined();
  expect(i3After?.sha256).toBe(i3Before?.sha256);

  expect(i4After?.hasSMask).toBe(true);
});

test('Compress PDF shrinks scan-a85-chain.pdf >50% and normalizes filter to /DCTDecode', async ({
  page,
}) => {
  const inputBytes = await readFixture('scan-a85-chain.pdf');

  await openPage(page, '/pdf/compress-pdf/');
  await upload(page, 'scan-a85-chain.pdf');
  await page.getByRole('button', { name: 'Compress PDF' }).click();

  await expect(page.locator('main')).toContainText('2 images re-compressed');

  const dl = await download(page, /^Download scan-a85-chain-compressed\.pdf$/);
  expect(dl.bytes.length).toBeLessThan(inputBytes.length * 0.5);

  const imgs = await imageXObjects(dl.bytes);
  expect(imgs.length).toBeGreaterThan(0);
  for (const img of imgs) {
    expect(img.filter).toBe('/DCTDecode');
  }
});

test('Compress PDF target mode hits Under 500 KB on scan-a85-chain.pdf', async ({
  page,
}) => {
  await openPage(page, '/pdf/compress-pdf/');

  await page.getByRole('radio', { name: 'Target size' }).click();
  await page.getByRole('button', { name: 'Under 500 KB' }).click();

  await upload(page, 'scan-a85-chain.pdf');
  await page.getByRole('button', { name: 'Compress PDF' }).click();

  const dl = await download(page, /^Download scan-a85-chain-compressed\.pdf$/);
  expect(dl.bytes.length).toBeLessThanOrEqual(500_000);
});

test('Compress PDF does not enlarge text.pdf and strips secret metadata', async ({
  page,
}) => {
  const inputBytes = await readFixture('text.pdf');

  await openPage(page, '/pdf/compress-pdf/');
  await upload(page, 'text.pdf');
  await page.getByRole('button', { name: 'Compress PDF' }).click();

  const dl = await download(page, /^Download text-compressed\.pdf$/);
  expect(dl.bytes.length).toBeLessThanOrEqual(inputBytes.length);
  expect(containsText(dl.bytes, 'Jane Secret')).toBe(false);
  expect(containsText(dl.bytes, 'SecretTool')).toBe(false);
});

test('Encrypted PDF with user password shows password-protected error in Merge', async ({
  page,
}) => {
  await openPage(page, '/pdf/merge-pdf/');
  await upload(page, 'enc_user.pdf');

  await expect(page.getByRole('alert')).toContainText('password-protected');
});

test('Encrypted owner-locked PDF shows locked message with link to PDF to JPG in Merge', async ({
  page,
}) => {
  await openPage(page, '/pdf/merge-pdf/');
  await upload(page, 'enc_owner.pdf');

  const alert = page.getByRole('alert');
  await expect(alert).toContainText('locked against editing');
  await expect(alert.locator('a[href="/pdf/pdf-to-jpg/"]')).toBeVisible();
});

test('Encrypted owner-locked PDF converts to 5 images in PDF to JPG', async ({
  page,
}) => {
  await openPage(page, '/pdf/pdf-to-jpg/');
  await upload(page, 'enc_owner.pdf');

  const convertBtn = page.getByRole('button', { name: 'Convert to images' });
  await expect(convertBtn).toBeEnabled();
  await convertBtn.click();

  const dl = await download(page, 'Download all (5 ZIP)');
  const entries = unzip(dl.bytes);
  expect(entries).toHaveLength(5);
});

test('Sign PDF embeds drawn signature on page 1 and strips secret metadata', async ({
  page,
}) => {
  const inputBytes = await readFixture('text.pdf');
  const beforePage1Count = (await imageXObjects(inputBytes)).filter(
    (img) => img.page === 1
  ).length;

  await openPage(page, '/pdf/sign-pdf/');

  const pad = page.getByLabel('Draw your signature here');
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  expect(box).not.toBeNull();
  if (!box) throw new Error('Signature canvas has no bounding box');

  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.35, {
    steps: 6,
  });
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.65, {
    steps: 6,
  });
  await page.mouse.up();

  await expect(page.locator('main')).toContainText('Signature ready');

  await upload(page, 'text.pdf');

  const placeBtn = page.getByRole('button', { name: 'Place signature' });
  await expect(placeBtn).toBeEnabled();
  await placeBtn.click();

  await page.getByRole('button', { name: 'Save signed PDF' }).click();
  const dl = await download(page, /^Download text-signed\.pdf$/);

  const afterPage1Count = (await imageXObjects(dl.bytes)).filter(
    (img) => img.page === 1
  ).length;
  expect(afterPage1Count).toBe(beforePage1Count + 1);
  expect(containsText(dl.bytes, 'Jane Secret')).toBe(false);
  expect(containsText(dl.bytes, 'SecretTool')).toBe(false);
});
