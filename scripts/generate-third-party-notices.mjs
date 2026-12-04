import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const BUILD_ONLY_DEPENDENCIES = new Set([
  'astro',
  '@astrojs/react',
  '@tailwindcss/vite',
  'tailwindcss',
]);

function normalizeRepoUrl(repo) {
  if (!repo) return 'Not specified';
  const raw = typeof repo === 'string' ? repo : repo.url;
  if (!raw || typeof raw !== 'string') return 'Not specified';
  return raw
    .trim()
    .replace(/^git\+/, '')
    .replace(/\.git$/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/^ssh:\/\/git@github\.com\//, 'https://github.com/');
}

function resolvePackageDir(pkgName, fromDir, rootDir) {
  let current = path.resolve(fromDir);
  const resolvedRoot = path.resolve(rootDir);

  while (true) {
    const candidate = path.join(current, 'node_modules', ...pkgName.split('/'));
    if (fs.existsSync(path.join(candidate, 'package.json'))) {
      return candidate;
    }
    if (current === resolvedRoot) {
      break;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return null;
}

function collectNestedLicenseFiles(dir, pkgDir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (dir !== pkgDir || /^licen[cs]es?$/i.test(entry.name)) {
        results.push(...collectNestedLicenseFiles(full, pkgDir));
      }
    } else if (entry.isFile() && dir !== pkgDir) {
      const content = fs.readFileSync(full, 'utf8').trim();
      if (content) {
        const rel = path.relative(pkgDir, full).replaceAll('\\', '/');
        results.push(`--- Additional notice (${rel}) ---\n\n${content}`);
      }
    }
  }
  return results.sort((a, b) => a.localeCompare(b));
}

function findMatchingFile(dir, pattern) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const matches = entries
    .filter((entry) => entry.isFile() && pattern.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
  return matches.length > 0 ? path.join(dir, matches[0]) : null;
}

/**
 * Recursively collects runtime production dependencies and reads their LICENSE/NOTICE texts.
 * Excludes build-only tooling listed in BUILD_ONLY_DEPENDENCIES.
 */
export function collectThirdPartyNotices(
  rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
) {
  const rootPkgPath = path.join(rootDir, 'package.json');
  const rootPkg = JSON.parse(fs.readFileSync(rootPkgPath, 'utf8'));
  const collected = new Map();

  function visit(pkgName, fromDir) {
    const pkgDir = resolvePackageDir(pkgName, fromDir, rootDir);
    if (!pkgDir) {
      throw new Error(`Could not locate runtime package "${pkgName}" in node_modules.`);
    }

    const pkgJson = JSON.parse(
      fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8')
    );
    const name = pkgJson.name ?? pkgName;
    const version = pkgJson.version ?? '0.0.0';
    const key = `${name}@${version}`;
    if (collected.has(key)) {
      return;
    }

    const licenseFile = findMatchingFile(pkgDir, /^(licen[cs]e|copying)/i);
    if (!licenseFile) {
      throw new Error(
        `Missing LICENSE/COPYING file for runtime package "${name}@${version}" in "${pkgDir}".`
      );
    }

    const licenseText = fs.readFileSync(licenseFile, 'utf8').trim();
    if (!licenseText) {
      throw new Error(
        `License file "${licenseFile}" for runtime package "${name}@${version}" is empty.`
      );
    }

    const nestedLicenses = collectNestedLicenseFiles(pkgDir, pkgDir);
    const fullLicenseText =
      nestedLicenses.length > 0
        ? `${licenseText}\n\n${nestedLicenses.join('\n\n')}`
        : licenseText;

    const noticeFile = findMatchingFile(pkgDir, /^notice/i);
    const noticeText = noticeFile ? fs.readFileSync(noticeFile, 'utf8').trim() : '';

    collected.set(key, {
      name,
      version,
      license:
        typeof pkgJson.license === 'string'
          ? pkgJson.license
          : pkgJson.license?.type ?? 'See license text',
      repository: normalizeRepoUrl(pkgJson.repository),
      licenseText: fullLicenseText,
      noticeText,
    });

    const childDeps = Object.keys(pkgJson.dependencies ?? {});
    for (const child of childDeps) {
      visit(child, pkgDir);
    }
  }

  for (const dep of Object.keys(rootPkg.dependencies ?? {})) {
    if (BUILD_ONLY_DEPENDENCIES.has(dep)) continue;
    visit(dep, rootDir);
  }

  return Array.from(collected.values()).sort((a, b) =>
    `${a.name}@${a.version}`.localeCompare(`${b.name}@${b.version}`)
  );
}

/**
 * Formats collected package notices into a plain-text bundle for distribution.
 */
export function formatThirdPartyNotices(entries) {
  const header = [
    'ToolShark Third-Party Software Notices',
    '======================================',
    '',
    'This file lists the runtime open-source libraries distributed with ToolShark,',
    'together with their versions, licences, repositories, and full licence texts.',
    '',
  ].join('\n');

  const blocks = entries.map((entry) => {
    const lines = [
      '--------------------------------------------------------------------------------',
      `Package: ${entry.name}`,
      `Version: ${entry.version}`,
      `Licence: ${entry.license}`,
      `Repository: ${entry.repository}`,
      '',
      entry.licenseText,
    ];
    if (entry.noticeText) {
      lines.push('', 'NOTICE:', entry.noticeText);
    }
    return lines.join('\n');
  });

  return `${header}\n${blocks.join('\n\n')}\n`;
}

/**
 * Generates and writes public/third-party-notices.txt from runtime dependencies.
 */
export function writeThirdPartyNotices(
  rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
) {
  const entries = collectThirdPartyNotices(rootDir);
  const outPath = path.join(rootDir, 'public', 'third-party-notices.txt');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, formatThirdPartyNotices(entries), 'utf8');
  return entries;
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  writeThirdPartyNotices();
}
