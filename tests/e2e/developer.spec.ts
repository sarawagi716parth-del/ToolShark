import jsQR from 'jsqr';
import {
  download,
  openPage,
  readFixture,
  upload,
  uploadBuffer,
} from './helpers/files';
import { pngSize } from './helpers/images';
import { expect, test } from './helpers/test';

async function decodeQrCanvas(
  page: Parameters<typeof openPage>[0]
): Promise<string | null> {
  const imageData = await page.evaluate(() => {
    const canvas = document.querySelector(
      'canvas[aria-label="Generated QR code"]'
    ) as HTMLCanvasElement | null;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < img.data.length; i += chunk) {
      bin += String.fromCharCode(...img.data.subarray(i, i + chunk));
    }
    return {
      b64: btoa(bin),
      width: img.width,
      height: img.height,
    };
  });
  if (!imageData) return null;
  const decoded = jsQR(
    Uint8ClampedArray.from(Buffer.from(imageData.b64, 'base64')),
    imageData.width,
    imageData.height
  );
  return decoded?.data ?? null;
}

test('JSON formatter preserves big integers and shows exact error position', async ({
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

test('CSV to JSON uploads buffered CSV preserving leading zeros and JSON to CSV protects formulas', async ({
  page,
}) => {
  await openPage(page, '/developer/csv-to-json/');

  await uploadBuffer(page, 'phones.csv', 'text/csv', 'name,phone\nAsha,09876543210');

  const jsonDl = await download(page, 'Download JSON');
  const parsed = JSON.parse(new TextDecoder().decode(jsonDl.bytes));
  expect(parsed).toEqual([{ name: 'Asha', phone: '09876543210' }]);

  await page.getByRole('radio', { name: 'JSON to CSV' }).click();
  await page.getByLabel('JSON input').fill('[{"x":"=SUM(A1)","n":-5}]');

  const csvDl = await download(page, 'Download CSV');
  const csvText = new TextDecoder().decode(csvDl.bytes);
  expect(csvText).toContain("'=SUM(A1)");
  expect(csvText).toContain('-5');
});

test('QR generator builds valid Wi-Fi and UPI QR codes and downloads PNG at chosen size', async ({
  page,
}) => {
  await openPage(page, '/developer/qr-code-generator/');

  await page.getByRole('radio', { name: 'Wi-Fi' }).click();
  await page.getByLabel('Network name (SSID)').fill('My;Net');
  await page.getByLabel('Password').fill('p"ss:1');

  await expect
    .poll(() => decodeQrCanvas(page))
    .toBe('WIFI:T:WPA;S:My\\;Net;P:p\\"ss\\:1;H:false;;');

  await page.getByRole('radio', { name: 'UPI payment' }).click();
  await page.getByLabel('UPI ID').fill('asha@okaxis');
  await page.getByLabel('Payee name').fill('Asha Shop');
  await page.getByLabel('Amount (INR, optional)').fill('150');

  await expect
    .poll(() => decodeQrCanvas(page))
    .toBe('upi://pay?pa=asha%40okaxis&pn=Asha%20Shop&am=150.00&cu=INR');

  const pngDl = await download(page, 'Download PNG');
  expect(pngSize(pngDl.bytes)).toEqual({ width: 512, height: 512 });
});

test('Word counter counts words and sentences accurately', async ({ page }) => {
  await openPage(page, '/developer/word-counter/');

  await page.getByLabel('Text to count').fill('Hello world. How are you?');
  await expect(page.locator('main')).toContainText('5 words');
  await expect(page.locator('main')).toContainText('2 sentences');
});

test('Text diff checker counts added and removed lines cleanly', async ({
  page,
}) => {
  await openPage(page, '/developer/text-diff-checker/');

  await page.getByLabel('Original').fill('a\nb\nc');
  await page.getByLabel('Changed').fill('a\nB\nc');

  const summary = page.getByRole('region', { name: 'Diff summary' });
  await expect(summary).toContainText('1 added');
  await expect(summary).toContainText('1 removed');
});

test('Password generator creates requested count with all 4 character sets', async ({
  page,
}) => {
  await openPage(page, '/developer/password-generator/');

  await page.getByLabel('Password length', { exact: true }).fill('24');
  await page.getByLabel('How many passwords', { exact: true }).fill('5');
  await page.getByRole('button', { name: 'Generate new' }).click();

  const items = page
    .getByRole('list', { name: 'Generated passwords' })
    .getByRole('listitem');
  await expect(items).toHaveCount(5);

  for (let i = 0; i < 5; i += 1) {
    const pwd = (await items.nth(i).locator('code').innerText()).trim();
    expect(pwd).toHaveLength(24);
    expect(pwd).toMatch(/[A-Z]/);
    expect(pwd).toMatch(/[a-z]/);
    expect(pwd).toMatch(/[0-9]/);
    expect(pwd).toMatch(/[!@#$%^&*()\-_=+[\]{};:,.<>/?~]/);
  }
});

test('Base64 encodes Devanagari text and round-trips binary PNG identically', async ({
  page,
}) => {
  await openPage(page, '/developer/base64-encoder-decoder/');

  await page.getByLabel('Plain text').fill('नमस्ते');
  await expect(page.getByLabel('Base64 output')).toHaveValue(
    '4KSo4KSu4KS44KWN4KSk4KWH'
  );

  await page.getByRole('radio', { name: 'File' }).click();
  await upload(page, 'logo-alpha.png');

  const base64Output = page.getByLabel('File Base64 output', { exact: true });
  await expect(base64Output).not.toHaveValue('');
  const encodedStr = await base64Output.inputValue();

  await page.getByRole('radio', { name: 'Decode' }).click();
  await page.getByLabel('Base64 or data URL input').fill(encodedStr);

  const dl = await download(page, 'Download toolshark-decoded.png');
  expect(dl.filename).toBe('toolshark-decoded.png');

  const expectedBytes = await readFixture('logo-alpha.png');
  expect(Array.from(dl.bytes)).toEqual(Array.from(expectedBytes));
});

test('Color converter outputs HSL, OKLCH, and white WCAG contrast', async ({
  page,
}) => {
  await openPage(page, '/developer/color-converter/');

  await page.getByLabel('Colour input').fill('#3366cc');
  await expect(page.locator('main')).toContainText('hsl(220, 60%, 50%)');
  await expect(page.locator('main')).toContainText(
    'oklch(53.25% 0.1679 262.29)'
  );
  await expect(page.locator('main')).toContainText('5.37');
});

test('PX to REM converter converts 24 px to 1.5rem', async ({ page }) => {
  await openPage(page, '/developer/px-to-rem-converter/');

  await page.getByLabel('Pixels (px)').fill('24');
  await expect(page.locator('main')).toContainText('1.5rem');
});
