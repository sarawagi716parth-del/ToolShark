import { triggerBlobDownload } from './files';

export const MAX_TEXT_TOOL_BYTES = 10 * 1024 * 1024; // 10 MB

const encoder = new TextEncoder();

/**
 * Checks whether pasted text or an uploaded file is within the size limit.
 */
export function checkSizeLimit(
  input: string | Uint8Array | number,
  maxBytes = MAX_TEXT_TOOL_BYTES
): string | null {
  const byteLength =
    typeof input === 'number'
      ? input
      : typeof input === 'string'
        ? encoder.encode(input).byteLength
        : input.byteLength;

  if (byteLength > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `Input exceeds the ${mb} MB browser limit.`;
  }
  return null;
}

/**
 * Triggers a download for UTF-8 text and revokes the temporary object URL after click.
 */
export function downloadText(
  text: string,
  filename: string,
  mime = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([text], { type: mime });
  triggerBlobDownload(blob, filename);
}

/**
 * Triggers a download for binary bytes and revokes the temporary object URL after click.
 */
export function downloadBytes(
  bytes: Uint8Array,
  filename: string,
  mime = 'application/octet-stream'
): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mime });
  triggerBlobDownload(blob, filename);
}
