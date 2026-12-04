import { categories, tools } from '../../src/data/tools';
import { openPage } from './helpers/files';
import { expect, test } from './helpers/test';

const liveRoutes = [
  '/',
  ...categories.map((cat) => `/${cat.slug}/`),
  ...tools
    .filter((tool) => tool.status === 'live')
    .map((tool) => `/${tool.category}/${tool.slug}/`),
];

test('every live page returns 200, has no horizontal overflow, and stays safe on "abc" input', async ({
  page,
}) => {
  test.setTimeout(300_000);

  for (const route of liveRoutes) {
    const response = await openPage(page, route);
    expect(response?.status(), `status on ${route}`).toBe(200);

    const overflowBefore = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowBefore, `horizontal overflow on ${route}`).toBe(false);

    const inputs = page.locator(
      'input[type="text"], input[type="search"], input:not([type]), textarea'
    );
    const count = await inputs.count();
    for (let i = 0; i < count; i += 1) {
      const field = inputs.nth(i);
      if (
        (await field.isVisible()) &&
        (await field.isEditable())
      ) {
        await field.fill('abc');
      }
    }

    const bodyText = await page.locator('body').innerText();
    expect(bodyText, `NaN on ${route}`).not.toContain('NaN');
    expect(bodyText, `Infinity on ${route}`).not.toContain('Infinity');
    expect(bodyText, `undefined on ${route}`).not.toContain('undefined');

    const overflowAfter = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowAfter, `horizontal overflow after typing on ${route}`).toBe(
      false
    );
  }
});

test('home footer links to /licenses/ and serves valid open-source notices', async ({
  page,
}) => {
  await openPage(page, '/');

  const footerLink = page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'Open-source licences' });
  await expect(footerLink).toHaveAttribute('href', '/licenses/');

  await footerLink.click();
  await expect(page).toHaveURL(/\/licenses\/$/);

  const licensesRes = await page.request.get('/licenses/');
  expect(licensesRes.status()).toBe(200);

  await expect(
    page.getByRole('link', { name: 'third-party-notices.txt', exact: true })
  ).toBeVisible();
  await expect(page.locator('a[href="/licenses/GPL-3.0.txt"]')).toBeVisible();

  const noticesRes = await page.request.get('/third-party-notices.txt');
  expect(noticesRes.status()).toBe(200);
  const noticesText = await noticesRes.text();
  expect(noticesText).toContain('heic-to');
  expect(noticesText).toContain('GNU LESSER GENERAL PUBLIC LICENSE');
  expect(noticesText).toContain('pdfjs-dist');
  expect(noticesText).toContain('Apache License');
  expect(noticesText).toContain('mediabunny');
  expect(noticesText).toContain('@mediabunny/mp3-encoder');
  expect(noticesText).toContain('gifenc');
  expect(noticesText).toContain('GNU LIBRARY GENERAL PUBLIC LICENSE');

  const gplRes = await page.request.get('/licenses/GPL-3.0.txt');
  expect(gplRes.status()).toBe(200);
});

test('Content Security Policy meta tag enforces local-only privacy directives', async ({
  page,
}) => {
  for (const route of ['/', '/pdf/compress-pdf/', '/video/video-trimmer/']) {
    await openPage(page, route);
    const cspContent = await page
      .locator('meta[http-equiv="content-security-policy"]')
      .getAttribute('content');

    expect(cspContent, `CSP meta missing on ${route}`).toBeTruthy();
    expect(cspContent).toContain("default-src 'self'");
    expect(cspContent).toContain("connect-src 'self' blob: data:");
    expect(cspContent).toContain("media-src 'self' blob:");
    expect(cspContent).toContain("object-src 'none'");
    expect(cspContent).not.toContain('upgrade-insecure-requests');
    expect(cspContent).not.toContain("'unsafe-eval'");
  }
});
