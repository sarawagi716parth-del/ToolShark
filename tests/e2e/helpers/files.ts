// @ts-expect-error -- Playwright runs in Node; repo omits @types/node intentionally
import { promises as fsMod } from 'node:fs';
// @ts-expect-error -- Playwright runs in Node; repo omits @types/node intentionally
import pathMod from 'node:path';
// @ts-expect-error -- Playwright runs in Node; repo omits @types/node intentionally
import { fileURLToPath as fileURLToPathMod } from 'node:url';
import type { Locator, Page, Response } from '@playwright/test';

const fs = fsMod as {
  readFile(filePath: string): Promise<Uint8Array>;
};
const path = pathMod as {
  resolve(...segments: string[]): string;
  dirname(p: string): string;
  join(...segments: string[]): string;
};
const fileURLToPath = fileURLToPathMod as (url: string) => string;

const FIXTURES_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'fixtures'
);

export function fixture(name: string): string {
  return path.join(FIXTURES_DIR, name);
}

export async function openPage(
  page: Page,
  urlPath: string
): Promise<Response | null> {
  const response = await page.goto(urlPath);
  await page.waitForFunction(
    () => document.querySelectorAll('astro-island[ssr]').length === 0
  );
  return response;
}

export async function readFixture(name: string): Promise<Uint8Array> {
  return new Uint8Array(await fs.readFile(fixture(name)));
}

export async function upload(
  page: Page,
  names: string | string[],
  locator?: Locator
): Promise<void> {
  await page.waitForLoadState('networkidle');
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
  const list = Array.isArray(names) ? names : [names];
  const filePaths = list.map((name) => fixture(name));
  const target = locator ?? page.locator('input[type="file"]').first();
  await target.setInputFiles(filePaths);
}

export async function download(
  page: Page,
  buttonName: string | RegExp
): Promise<{ bytes: Uint8Array; filename: string }> {
  const button = page.getByRole('button', { name: buttonName }).first();
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    button.click(),
  ]);

  const filePath = await dl.path();
  if (filePath) {
    return {
      bytes: new Uint8Array(await fs.readFile(filePath)),
      filename: dl.suggestedFilename(),
    };
  }

  const stream = await dl.createReadStream();
  if (!stream) {
    throw new Error(
      `Could not read download stream for ${dl.suggestedFilename()}`
    );
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  for await (const rawChunk of stream as AsyncIterable<Uint8Array | string>) {
    const chunk =
      typeof rawChunk === 'string'
        ? new TextEncoder().encode(rawChunk)
        : new Uint8Array(rawChunk);
    chunks.push(chunk);
    total += chunk.length;
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }
  return {
    bytes: combined,
    filename: dl.suggestedFilename(),
  };
}
