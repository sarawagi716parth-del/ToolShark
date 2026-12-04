const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

export interface DetectedFileType {
  ext: string;
  mime: string;
}

export function encodeBytesToBase64(
  bytes: Uint8Array,
  urlSafe = false
): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64 = btoa(binary);
  if (!urlSafe) return base64;
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function encodeTextToBase64(text: string, urlSafe = false): string {
  return encodeBytesToBase64(textEncoder.encode(text), urlSafe);
}

/**
 * Decodes standard or URL-safe Base64 (including optional data URL prefix,
 * whitespace, and missing '=' padding) into raw bytes.
 */
export function decodeBase64ToBytes(input: string): Uint8Array {
  let payload = input.trim();
  const dataUrlMatch = /^data:([^;,\s]*);base64,(.*)$/is.exec(payload);
  if (dataUrlMatch) {
    payload = dataUrlMatch[2];
  }

  const normalized = payload
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  if (normalized === '') {
    return new Uint8Array(0);
  }

  if (normalized.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    throw new Error("This isn't valid Base64.");
  }

  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    '='
  );

  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error("This isn't valid Base64.");
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function decodeBase64ToText(input: string): string {
  const bytes = decodeBase64ToBytes(input);
  try {
    return textDecoder.decode(bytes);
  } catch {
    throw new Error(
      'Decoded bytes are not valid UTF-8 text. Switch to File mode to download raw bytes.'
    );
  }
}

export function detectBinaryFileType(bytes: Uint8Array): DetectedFileType {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return { ext: 'gif', mime: 'image/gif' };
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  ) {
    return { ext: 'zip', mime: 'application/zip' };
  }
  return { ext: 'bin', mime: 'application/octet-stream' };
}

export function buildDataUrl(bytes: Uint8Array, mime: string): string {
  const safeMime = mime || 'application/octet-stream';
  return `data:${safeMime};base64,${encodeBytesToBase64(bytes, false)}`;
}
