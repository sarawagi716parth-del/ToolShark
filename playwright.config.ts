import { defineConfig, devices } from '@playwright/test';

const nodeProcess = (
  globalThis as unknown as {
    process?: { env?: Record<string, string | undefined> };
  }
).process;
const isCI = Boolean(nodeProcess?.env?.CI);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  workers: isCI ? 1 : 2,
  retries: isCI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4322',
    acceptDownloads: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run serve -- --port 4322 --ignore-lock',
    url: 'http://localhost:4322',
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'mobile',
      testMatch: ['**/smoke.spec.ts', '**/sign-touch.spec.ts'],
      use: {
        browserName: 'chromium',
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 3,
      },
    },
    {
      name: 'firefox',
      testMatch: ['**/smoke.spec.ts', '**/calculators.spec.ts', '**/cross-browser.spec.ts'],
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'webkit',
      testMatch: ['**/smoke.spec.ts', '**/calculators.spec.ts', '**/cross-browser.spec.ts'],
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
});
