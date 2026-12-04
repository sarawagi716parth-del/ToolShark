import { promises as fs } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { tools } from '../../src/data/tools';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const MAX_TOOL_SCRIPT_BYTES = 350 * 1024;

async function collectHtmlFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectHtmlFiles(full)));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

function matchTagContent(html: string, regex: RegExp): string | null {
  const match = regex.exec(html);
  return match?.[1] ? decodeBasicHtmlEntities(match[1].trim()) : null;
}

test('built pages have unique titles, descriptions, OG tags, icons, and robots.txt', async () => {
  const htmlFiles = await collectHtmlFiles(DIST_DIR);
  expect(htmlFiles.length).toBe(54);

  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();

  for (const file of htmlFiles) {
    const rel = path.relative(DIST_DIR, file).replaceAll('\\', '/');
    const html = await fs.readFile(file, 'utf8');

    const title = matchTagContent(html, /<title>([^<]+)<\/title>/i);
    expect(title, `missing <title> on ${rel}`).toBeTruthy();

    const description = matchTagContent(
      html,
      /<meta\s+name=["']description["']\s+content=["']([^"']+)["'][^>]*>/i
    );
    expect(description, `missing meta description on ${rel}`).toBeTruthy();

    const ogTitle = matchTagContent(
      html,
      /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["'][^>]*>/i
    );
    const ogDesc = matchTagContent(
      html,
      /<meta\s+property=["']og:description["']\s+content=["']([^"']+)["'][^>]*>/i
    );
    const ogType = matchTagContent(
      html,
      /<meta\s+property=["']og:type["']\s+content=["']([^"']+)["'][^>]*>/i
    );
    expect(ogTitle, `missing og:title on ${rel}`).toBe(title);
    expect(ogDesc, `missing og:description on ${rel}`).toBe(description);
    expect(ogType, `missing og:type on ${rel}`).toBe('website');

    expect(html, `missing favicon.svg link on ${rel}`).toContain('href="/favicon.svg"');
    expect(html, `missing favicon.ico link on ${rel}`).toContain('href="/favicon.ico"');

    if (title) {
      const existing = titles.get(title);
      expect(
        existing,
        `duplicate <title> "${title}" on ${rel} and ${existing}`
      ).toBeUndefined();
      titles.set(title, rel);
    }

    if (description) {
      const existing = descriptions.get(description);
      expect(
        existing,
        `duplicate meta description "${description}" on ${rel} and ${existing}`
      ).toBeUndefined();
      descriptions.set(description, rel);
    }
  }

  for (const asset of ['favicon.svg', 'favicon.ico', 'robots.txt']) {
    const stat = await fs.stat(path.join(DIST_DIR, asset));
    expect(stat.isFile(), `${asset} missing from dist`).toBe(true);
    expect(stat.size, `${asset} is empty`).toBeGreaterThan(0);
  }
});

test('every live tool page direct script payload stays under 350 KB uncompressed', async () => {
  const scriptSrcRegex = /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;

  for (const tool of tools) {
    const htmlPath = path.join(DIST_DIR, tool.category, tool.slug, 'index.html');
    const html = await fs.readFile(htmlPath, 'utf8');

    let totalBytes = 0;
    const seen = new Set<string>();
    let match: RegExpExecArray | null;
    scriptSrcRegex.lastIndex = 0;
    while ((match = scriptSrcRegex.exec(html)) !== null) {
      const src = match[1];
      if (!src || !src.startsWith('/')) continue;
      if (seen.has(src)) continue;
      seen.add(src);
      const assetPath = path.join(DIST_DIR, src.replace(/^\//, ''));
      const stat = await fs.stat(assetPath);
      totalBytes += stat.size;
    }

    expect(
      totalBytes,
      `/${tool.category}/${tool.slug}/ direct script weight ${totalBytes} B exceeds ${MAX_TOOL_SCRIPT_BYTES} B`
    ).toBeLessThanOrEqual(MAX_TOOL_SCRIPT_BYTES);
  }
});
