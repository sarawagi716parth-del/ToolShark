const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const JPEG_STRIP_MARKERS = new Set([0xe1, 0xed, 0xfe]); // APP1 (EXIF/XMP), APP13 (IPTC), COM
const PNG_STRIP_CHUNKS = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt']);

export interface StripJpegResult {
  bytes: Uint8Array;
  trailingBytesRemoved: number;
}

function concatChunks(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function isApp2MpfPayload(bytes: Uint8Array, payloadStart: number, payloadEnd: number): boolean {
  if (payloadEnd - payloadStart < 4) return false;
  return (
    bytes[payloadStart] === 0x4d && // 'M'
    bytes[payloadStart + 1] === 0x50 && // 'P'
    bytes[payloadStart + 2] === 0x46 && // 'F'
    bytes[payloadStart + 3] === 0x00 // '\0'
  );
}

function shouldStripJpegSegment(
  marker: number,
  bytes: Uint8Array,
  payloadStart: number,
  payloadEnd: number
): boolean {
  if (JPEG_STRIP_MARKERS.has(marker)) {
    return true;
  }
  if (marker === 0xe2 && isApp2MpfPayload(bytes, payloadStart, payloadEnd)) {
    return true;
  }
  return false;
}

/**
 * Losslessly strips APP1 (EXIF/XMP), APP13 (IPTC), COM, APP2 MPF\0 segments,
 * and any trailing data appended after the primary image's EOI (0xFF 0xD9) marker.
 * Keeps APP0, APP2 ICC_PROFILE\0, quantization/Huffman tables, and all scan data intact.
 */
export function stripJpegMetadata(bytes: Uint8Array): StripJpegResult {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Not a valid JPEG file.');
  }

  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;
  let trailingBytesRemoved = 0;

  while (pos < bytes.length) {
    // Skip padding 0xFF bytes before marker.
    while (pos < bytes.length && bytes[pos] === 0xff) {
      pos += 1;
    }
    if (pos >= bytes.length) {
      break;
    }

    const marker = bytes[pos];
    const markerStart = pos - 1;
    pos += 1;

    // EOI (0xD9): keep up to and including EOI, drop everything after.
    if (marker === 0xd9) {
      kept.push(bytes.subarray(markerStart, pos));
      trailingBytesRemoved = bytes.length - pos;
      break;
    }

    // Standalone markers without payload length (TEM 0x01, RST0-RST7 0xD0-0xD7, SOI 0xD8).
    if (marker === 0x01 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) {
      kept.push(bytes.subarray(markerStart, pos));
      continue;
    }

    if (pos + 2 > bytes.length) {
      throw new Error('Truncated JPEG segment.');
    }
    const segLen = (bytes[pos] << 8) | bytes[pos + 1];
    if (segLen < 2 || pos + segLen > bytes.length) {
      throw new Error('Invalid JPEG segment length.');
    }

    const segEnd = pos + segLen;

    // SOS (0xDA): keep SOS header, then walk compressed scan stream for markers / EOI.
    if (marker === 0xda) {
      kept.push(bytes.subarray(markerStart, segEnd));
      pos = segEnd;

      const scanStart = pos;
      let hitEoi = false;

      while (pos < bytes.length) {
        if (bytes[pos] !== 0xff) {
          pos += 1;
          continue;
        }
        const ffStart = pos;
        while (pos < bytes.length && bytes[pos] === 0xff) {
          pos += 1;
        }
        if (pos >= bytes.length) {
          kept.push(bytes.subarray(scanStart, pos));
          break;
        }

        const nextMarker = bytes[pos];
        // Escaped 0xFF data byte (0x00) or restart marker (RST0-RST7) stay inside scan data.
        if (nextMarker === 0x00 || (nextMarker >= 0xd0 && nextMarker <= 0xd7)) {
          pos += 1;
          continue;
        }

        // EOI (0xD9) ends the primary image; drop all trailing bytes after it.
        if (nextMarker === 0xd9) {
          kept.push(bytes.subarray(scanStart, pos + 1));
          pos += 1;
          trailingBytesRemoved = bytes.length - pos;
          hitEoi = true;
          break;
        }

        // Another marker between progressive/multi-scan segments: flush scan data up to ffStart,
        // and rewind pos to ffStart + 1 (or handle from outer loop with pos pointing to nextMarker).
        if (ffStart > scanStart) {
          kept.push(bytes.subarray(scanStart, ffStart));
        }
        // Set pos so outer loop sees markerStart = pos - 1 = ffStart (pointing at the 0xFF before nextMarker).
        pos = ffStart + 1;
        break;
      }

      if (hitEoi) {
        break;
      }
      if (pos >= bytes.length) {
        break;
      }
      continue;
    }

    if (!shouldStripJpegSegment(marker, bytes, pos + 2, segEnd)) {
      kept.push(bytes.subarray(markerStart, segEnd));
    }
    pos = segEnd;
  }

  return {
    bytes: concatChunks(kept),
    trailingBytesRemoved,
  };
}

/**
 * Losslessly strips eXIf, tEXt, iTXt, and zTXt chunks from PNG bytes,
 * keeping IHDR, IDAT, IEND, and color profile chunks intact.
 */
export function stripPngMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 8) {
    throw new Error('Not a valid PNG file.');
  }
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      throw new Error('Not a valid PNG file.');
    }
  }

  const kept: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;

  while (pos < bytes.length) {
    if (pos + 12 > bytes.length) {
      throw new Error('Truncated PNG chunk.');
    }
    const dataLen =
      ((bytes[pos] << 24) |
        (bytes[pos + 1] << 16) |
        (bytes[pos + 2] << 8) |
        bytes[pos + 3]) >>>
      0;
    const chunkEnd = pos + 12 + dataLen;
    if (chunkEnd > bytes.length) {
      throw new Error('Invalid PNG chunk length.');
    }

    const chunkType = String.fromCharCode(
      bytes[pos + 4],
      bytes[pos + 5],
      bytes[pos + 6],
      bytes[pos + 7]
    );

    if (!PNG_STRIP_CHUNKS.has(chunkType)) {
      kept.push(bytes.subarray(pos, chunkEnd));
    }

    pos = chunkEnd;
    if (chunkType === 'IEND') {
      break;
    }
  }

  return concatChunks(kept);
}
