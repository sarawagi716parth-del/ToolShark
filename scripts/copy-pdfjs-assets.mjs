import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = path.join(rootDir, 'node_modules', 'pdfjs-dist');
const destRoot = path.join(rootDir, 'public', 'pdfjs');

const assetDirs = ['cmaps', 'standard_fonts', 'wasm', 'iccs'];

fs.mkdirSync(destRoot, { recursive: true });

for (const dir of assetDirs) {
  const src = path.join(srcRoot, dir);
  const dest = path.join(destRoot, dir);
  if (!fs.existsSync(src)) continue;
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true });
}
