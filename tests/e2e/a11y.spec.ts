import AxeBuilder from '@axe-core/playwright';
import { categories, tools } from '../../src/data/tools';
import { openPage, upload } from './helpers/files';
import { expect, test } from './helpers/test';

const A11Y_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const staticAndRegistryRoutes = [
  '/',
  ...categories.map((cat) => `/${cat.slug}/`),
  ...tools.map((tool) => `/${tool.category}/${tool.slug}/`),
  '/licenses/',
  '/404.html',
];

async function assertNoSeriousOrCriticalA11y(
  page: Parameters<typeof openPage>[0],
  label: string
): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(A11Y_TAGS).analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical'
  );

  if (severe.length > 0) {
    const details = severe
      .map(
        (v) =>
          `[${v.impact}] ${v.id} (${v.help}):\n` +
          v.nodes
            .map((n) => `  - target: ${n.target.join(', ')}\n    html: ${n.html}`)
            .join('\n')
      )
      .join('\n\n');
    expect(severe, `Axe violations on ${label}:\n${details}`).toEqual([]);
  }
}

test('all pages pass WCAG 2.1 AA axe audit cleanly', async ({ page }) => {
  test.setTimeout(240_000);

  for (const route of staticAndRegistryRoutes) {
    await openPage(page, route);
    await assertNoSeriousOrCriticalA11y(page, route);
  }
});

test('interactive tool states (results, file queues, errors, tabs) pass axe audit', async ({
  page,
}) => {
  test.setTimeout(120_000);

  // EMI calculator with results & table
  await openPage(page, '/finance/emi-calculator/');
  await page.getByLabel('Loan amount').fill('1,000,000');
  await expect(page.locator('main')).toContainText('9,650.22');
  await assertNoSeriousOrCriticalA11y(page, 'EMI calculator active');

  // Image compressor after processing a file
  await openPage(page, '/image/image-compressor/');
  await upload(page, 'photo-gps.jpg');
  await expect(page.getByRole('button', { name: 'Download', exact: true }).first()).toBeVisible();
  await assertNoSeriousOrCriticalA11y(page, 'Image compressor after file');

  // Merge PDF after 2 files added
  await openPage(page, '/pdf/merge-pdf/');
  await upload(page, ['text.pdf', 'signtest.pdf']);
  await expect(page.getByRole('button', { name: 'Merge PDFs' })).toBeEnabled();
  await assertNoSeriousOrCriticalA11y(page, 'Merge PDF with 2 files');

  // JSON formatter showing an error
  await openPage(page, '/developer/json-formatter/');
  await page.getByLabel('JSON input').fill('{"a":1,}');
  await expect(page.getByRole('alert')).toContainText('line 1, column 8');
  await assertNoSeriousOrCriticalA11y(page, 'JSON formatter error state');

  // QR generator on Wi-Fi tab with preview
  await openPage(page, '/developer/qr-code-generator/');
  await page.getByRole('radio', { name: 'Wi-Fi' }).click();
  await page.getByLabel('Network name (SSID)').fill('MyNet');
  await page.getByLabel('Password').fill('secret123');
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
  await assertNoSeriousOrCriticalA11y(page, 'QR generator Wi-Fi tab');
});

test('keyboard navigation, visible focus outline, and mobile menu toggle work cleanly', async ({
  page,
}) => {
  for (const route of ['/', '/finance/emi-calculator/', '/pdf/merge-pdf/']) {
    await openPage(page, route);
    for (let step = 0; step < 5; step += 1) {
      await page.keyboard.press('Tab');
      const focusState = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return { ok: false, reason: 'no active element' };
        const cs = getComputedStyle(el);
        const hasOutline = cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px';
        const hasRing = cs.boxShadow !== 'none';
        return {
          ok: hasOutline || hasRing,
          tag: el.tagName,
          outline: `${cs.outlineStyle} ${cs.outlineWidth}`,
        };
      });
      expect(focusState.ok, `Visible focus on ${route} step ${step}: ${JSON.stringify(focusState)}`).toBe(true);
    }
  }

  // Mobile menu keyboard open/close check
  await page.setViewportSize({ width: 360, height: 800 });
  await openPage(page, '/');

  const menuBtn = page.getByRole('button', { name: 'Toggle navigation menu' });
  await menuBtn.focus();
  await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');

  await page.keyboard.press('Enter');
  await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
  const mobileNav = page.locator('#mobile-nav');
  await expect(mobileNav).toBeVisible();

  await page.keyboard.press('Tab');
  const insideMobileNav = await page.evaluate(() =>
    Boolean(document.activeElement?.closest('#mobile-nav'))
  );
  expect(insideMobileNav).toBe(true);

  await page.keyboard.press('Escape');
  await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
  await expect(mobileNav).toBeHidden();
});
