import { zipSync } from 'fflate';
import { roundTo } from './number';

/**
 * Formats byte counts for human-readable display using 1024-byte units.
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB'] as const;
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  if (unitIdx === 0) {
    return `${Math.round(value)} B`;
  }
  const rounded = roundTo(value, 1);
  return `${rounded} ${units[unitIdx]}`;
}

/**
 * Computes percentage size reduction from original to result bytes (rounded to 1 decimal).
 */
export function percentSaved(
  originalBytes: number,
  resultBytes: number
): number {
  if (!Number.isFinite(originalBytes) || !Number.isFinite(resultBytes) || originalBytes <= 0) {
    return 0;
  }
  return roundTo(((originalBytes - resultBytes) / originalBytes) * 100, 1);
}

/**
 * Replaces a filename's extension (or appends one if none exists).
 */
export function renameWithExtension(filename: string, newExt: string): string {
  const cleanExt = newExt.trim().replace(/^\.+/, '');
  if (!cleanExt) {
    return filename;
  }
  const lastDot = filename.lastIndexOf('.');
  const lastSlash = Math.max(filename.lastIndexOf('/'), filename.lastIndexOf('\\'));
  if (lastDot > lastSlash + 1) {
    return `${filename.slice(0, lastDot)}.${cleanExt}`;
  }
  return `${filename}.${cleanExt}`;
}

/**
 * Formats an output filename with an optional -suffix and optional replacement extension.
 */
export function outputFilename(
  original: string,
  suffix: string,
  newExt?: string
): string {
  const lastSlash = Math.max(original.lastIndexOf('/'), original.lastIndexOf('\\'));
  const lastDot = original.lastIndexOf('.');
  const hasExt = lastDot > lastSlash + 1;
  const stem = hasExt ? original.slice(0, lastDot) : original;
  const origExt = hasExt ? original.slice(lastDot + 1) : '';
  const resolvedExt = newExt ? newExt.trim().replace(/^\.+/, '') : origExt;
  const cleanSuffix = suffix.trim().replace(/^-+/, '');
  const taggedStem = cleanSuffix ? `${stem}-${cleanSuffix}` : stem;
  return resolvedExt ? `${taggedStem}.${resolvedExt}` : taggedStem;
}

function deduplicateFilename(name: string, used: Set<string>): string {
  if (!used.has(name)) {
    used.add(name);
    return name;
  }
  const lastDot = name.lastIndexOf('.');
  const hasExt = lastDot > 0;
  const stem = hasExt ? name.slice(0, lastDot) : name;
  const ext = hasExt ? name.slice(lastDot) : '';

  let counter = 2;
  let candidate = `${stem}-${counter}${ext}`;
  while (used.has(candidate)) {
    counter += 1;
    candidate = `${stem}-${counter}${ext}`;
  }
  used.add(candidate);
  return candidate;
}

export interface ZipInputFile {
  name: string;
  data: Uint8Array | ArrayBuffer | Blob;
}

/**
 * Bundles multiple files into a single ZIP Blob using fflate,
 * automatically adding -2, -3 suffixes for duplicate filenames.
 */
export async function makeZip(files: ZipInputFile[]): Promise<Blob> {
  if (files.length === 0) {
    throw new Error('At least one file is required to create a ZIP archive.');
  }

  const entries: Record<string, Uint8Array> = {};
  const usedNames = new Set<string>();

  for (const file of files) {
    const safeName = deduplicateFilename(file.name || 'file', usedNames);
    let bytes: Uint8Array;
    if (file.data instanceof Uint8Array) {
      bytes = file.data;
    } else if (file.data instanceof ArrayBuffer) {
      bytes = new Uint8Array(file.data);
    } else {
      bytes = new Uint8Array(await file.data.arrayBuffer());
    }
    entries[safeName] = bytes;
  }

  const zipped = zipSync(entries);
  const copy = new Uint8Array(zipped.byteLength);
  copy.set(zipped);
  return new Blob([copy], { type: 'application/zip' });
}

/**
 * Triggers a browser download for an in-memory Blob and revokes its temporary URL.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
