import { openPage } from './helpers/files';
import { expect, test } from './helpers/test';

const NON_HTML_ASSET_RE = /\.(txt|pdf|png|jpg|jpeg|webp|svg|ico|woff2?|css|js|xml)$/i;

test('all reachable internal links and linked static assets return HTTP 200', async ({
  page,
}) => {
  test.setTimeout(180_000);

  const visitedPages = new Set<string>();
  const checkedAssets = new Set<string>();
  const queue: string[] = ['/'];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visitedPages.has(current)) continue;
    visitedPages.add(current);

    const response = await openPage(page, current);
    expect(response?.status(), `status for ${current}`).toBe(200);

    const hrefs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href]'))
        .map((a) => a.getAttribute('href') || '')
        .filter((href) => href.startsWith('/'))
    );

    for (const rawHref of hrefs) {
      const cleanPath = rawHref.split('#')[0].split('?')[0];
      if (!cleanPath) continue;

      if (NON_HTML_ASSET_RE.test(cleanPath)) {
        if (!checkedAssets.has(cleanPath)) {
          checkedAssets.add(cleanPath);
          const assetRes = await page.request.get(cleanPath);
          expect(assetRes.status(), `asset status for ${cleanPath}`).toBe(200);
        }
      } else if (!visitedPages.has(cleanPath)) {
        queue.push(cleanPath);
      }
    }
  }

  expect(visitedPages.size).toBeGreaterThanOrEqual(53);
  expect(checkedAssets.has('/third-party-notices.txt')).toBe(true);
  expect(checkedAssets.has('/licenses/GPL-3.0.txt')).toBe(true);
});
