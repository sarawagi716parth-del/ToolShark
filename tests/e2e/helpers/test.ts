import { test as base, expect } from '@playwright/test';

const ALLOWED_ORIGIN = 'http://localhost:4322';

export const test = base.extend({
  page: async ({ page }, use) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const externalRequests: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (err) => {
      pageErrors.push(err instanceof Error ? err.message : String(err));
    });

    await page.context().route('**/*', async (route) => {
      const request = route.request();
      const url = request.url();
      if (
        url.startsWith('blob:') ||
        url.startsWith('data:') ||
        url.startsWith('about:')
      ) {
        await route.continue();
        return;
      }

      let parsed: URL | null = null;
      try {
        parsed = new URL(url);
      } catch {
        parsed = null;
      }

      if (parsed && parsed.origin === ALLOWED_ORIGIN) {
        await route.continue();
        return;
      }

      externalRequests.push(`${request.method()} ${url}`);
      await route.abort('blockedbyclient');
    });

    await use(page);

    const problems: string[] = [];
    if (consoleErrors.length > 0) {
      problems.push(
        `Console errors (${consoleErrors.length}):\n- ${consoleErrors.join('\n- ')}`
      );
    }
    if (pageErrors.length > 0) {
      problems.push(
        `Page errors (${pageErrors.length}):\n- ${pageErrors.join('\n- ')}`
      );
    }
    if (externalRequests.length > 0) {
      problems.push(
        `Blocked external requests (${externalRequests.length}):\n- ${externalRequests.join('\n- ')}`
      );
    }

    expect(problems, problems.join('\n\n')).toEqual([]);
  },
});

export { expect };
