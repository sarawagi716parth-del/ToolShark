import { openPage } from './helpers/files';
import { expect, test } from './helpers/test';

test('mobile signature pad supports touch drawing without scrolling the page', async ({
  page,
}) => {
  await openPage(page, '/pdf/sign-pdf/');

  const pad = page.getByLabel('Draw your signature here');
  await pad.scrollIntoViewIfNeeded();

  const box = await pad.boundingBox();
  expect(box).not.toBeNull();
  if (!box) throw new Error('Signature canvas has no bounding box');

  const scrollBefore = await page.evaluate(() => window.scrollY);

  const cdp = await page.context().newCDPSession(page);
  const startX = box.x + box.width * 0.2;
  const startY = box.y + box.height * 0.5;
  const midX = box.x + box.width * 0.5;
  const midY = box.y + box.height * 0.35;
  const endX = box.x + box.width * 0.8;
  const endY = box.y + box.height * 0.65;

  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: startX, y: startY, id: 1 }],
  });
  for (let i = 1; i <= 5; i += 1) {
    const t = i / 5;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: startX + (midX - startX) * t,
          y: startY + (midY - startY) * t,
          id: 1,
        },
      ],
    });
  }
  for (let i = 1; i <= 5; i += 1) {
    const t = i / 5;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        {
          x: midX + (endX - midX) * t,
          y: midY + (endY - midY) * t,
          id: 1,
        },
      ],
    });
  }
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });

  await expect(page.locator('main')).toContainText('Signature ready');

  const scrollAfter = await page.evaluate(() => window.scrollY);
  expect(scrollAfter).toBe(scrollBefore);
});
