import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  BUILD_ONLY_DEPENDENCIES,
  collectThirdPartyNotices,
} from '../../../scripts/generate-third-party-notices.mjs';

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
      'papaparse',
      'qrcode',
      'diff',
      'mediabunny',
      '@mediabunny/mp3-encoder',
      'gifenc',
    ]) {
      expect(names.has(required), `missing ${required}`).toBe(true);
    }

    const mp3Encoder = entries.find((e) => e.name === '@mediabunny/mp3-encoder');
    expect(mp3Encoder?.licenseText).toContain('GNU LIBRARY GENERAL PUBLIC LICENSE');
    expect(mp3Encoder?.licenseText).toContain('LAME');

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
