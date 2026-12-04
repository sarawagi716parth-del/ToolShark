import { readExifSummary } from '../image/exifMetadata';
import { stripJpegMetadata, stripPngMetadata } from '../image/stripMetadata';
import { runImageJob } from '../image/workerClient';

export interface TransferablePdfImage {
  kind: 'jpg' | 'png';
  buffer: ArrayBuffer;
}

function toExactBuffer(bytes: Uint8Array): ArrayBuffer {
  if (bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength) {
    return bytes.buffer as ArrayBuffer;
  }
  return bytes.slice().buffer;
}

function detectImageKind(file: File): 'jpg' | 'png' | 'webp' {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (mime === 'image/png' || name.endsWith('.png')) return 'png';
  if (mime === 'image/webp' || name.endsWith('.webp')) return 'webp';
  return 'jpg';
}

/**
 * Prepares JPG, PNG, or WebP images for pdf-lib embedding:
 * - JPEG with orientation 1/none: lossless stripJpegMetadata
 * - JPEG with any other orientation: re-encode upright via image worker
 * - PNG: lossless stripPngMetadata
 * - WebP: encode as JPEG (quality 0.92) via image worker
 */
export async function preparePdfImage(file: File): Promise<TransferablePdfImage> {
  const kind = detectImageKind(file);

  if (kind === 'webp') {
    const encoded = await runImageJob({
      op: 'encode',
      file,
      fileType: file.type,
      outputMime: 'image/jpeg',
      quality: 0.92,
    });
    return {
      kind: 'jpg',
      buffer: await encoded.blob.arrayBuffer(),
    };
  }

  if (kind === 'png') {
    const raw = new Uint8Array(await file.arrayBuffer());
    const cleaned = stripPngMetadata(raw);
    return {
      kind: 'png',
      buffer: toExactBuffer(cleaned),
    };
  }

  // JPEG: check EXIF orientation before deciding between lossless strip vs re-encode
  const summary = await readExifSummary(file);
  if (summary.orientation !== null && summary.orientation !== 1) {
    const upright = await runImageJob({
      op: 'encode',
      file,
      fileType: file.type || 'image/jpeg',
      outputMime: 'image/jpeg',
      quality: 0.92,
    });
    return {
      kind: 'jpg',
      buffer: await upright.blob.arrayBuffer(),
    };
  }

  const raw = new Uint8Array(await file.arrayBuffer());
  const stripped = stripJpegMetadata(raw).bytes;
  return {
    kind: 'jpg',
    buffer: toExactBuffer(stripped),
  };
}
