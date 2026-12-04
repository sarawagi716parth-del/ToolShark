// @ts-expect-error Vitest runs in Node; project omits @types/node intentionally
import fsMod from 'node:fs';
// @ts-expect-error Vitest runs in Node; project omits @types/node intentionally
import osMod from 'node:os';
// @ts-expect-error Vitest runs in Node; project omits @types/node intentionally
import pathMod from 'node:path';
// @ts-expect-error Vitest runs in Node; project omits @types/node intentionally
import { fileURLToPath as fileURLToPathMod } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  BUILD_ONLY_DEPENDENCIES,
  collectThirdPartyNotices,
} from '../../../scripts/generate-third-party-notices.mjs';

const fs = fsMod as {
  mkdtempSync(prefix: string): string;
  writeFileSync(file: string, data: string): void;
  mkdirSync(dir: string, opts: { recursive: boolean }): void;
  rmSync(target: string, opts: { recursive: boolean; force: boolean }): void;
};
const os = osMod as { tmpdir(): string };
const path = pathMod as {
  resolve(...segments: string[]): string;
  dirname(p: string): string;
  join(...segments: string[]): string;
};
const fileURLToPath = fileURLToPathMod as (url: string) => string;

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..'
);

describe('generate-third-party-notices', () => {
  it('collects every runtime dependency recursively with non-empty licence text and excludes build tools', () => {
    const entries = collectThirdPartyNotices(repoRoot);
    const names = new Set(entries.map((e) => e.name));

    for (const required of [
      'react',
      'react-dom',
      'scheduler',
      'pdf-lib',
      'pdfjs-dist',
      'fflate',
      'exifr',
      'heic-to',
    ]) {
      expect(names.has(required), `missing ${required}`).toBe(true);
    }

    for (const excluded of BUILD_ONLY_DEPENDENCIES) {
      expect(names.has(excluded), `should exclude ${excluded}`).toBe(false);
    }

    for (const entry of entries) {
      expect(entry.licenseText.trim().length, entry.name).toBeGreaterThan(0);
    }
  });

  it('fails clearly when a runtime dependency lacks a LICENSE or COPYING file', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'toolshark-notices-'));
    try {
      fs.writeFileSync(
        path.join(tmp, 'package.json'),
        JSON.stringify({
          name: 'tmp-app',
          dependencies: { 'unlicensed-demo': '1.0.0' },
        })
      );
      const pkgDir = path.join(tmp, 'node_modules', 'unlicensed-demo');
      fs.mkdirSync(pkgDir, { recursive: true });
      fs.writeFileSync(
        path.join(pkgDir, 'package.json'),
        JSON.stringify({ name: 'unlicensed-demo', version: '1.0.0' })
      );

      expect(() => collectThirdPartyNotices(tmp)).toThrow(
        /Missing LICENSE\/COPYING file for runtime package "unlicensed-demo@1\.0\.0"/
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
