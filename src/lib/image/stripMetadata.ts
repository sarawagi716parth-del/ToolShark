const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const JPEG_STRIP_MARKERS = new Set([0xe1, 0xed, 0xfe]); // APP1 (EXIF/XMP), APP13 (IPTC), COM
const PNG_STRIP_CHUNKS = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt']);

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

/**
 * Losslessly strips APP1 (EXIF/XMP), APP13 (IPTC), and COM segments from JPEG bytes,
 * keeping APP0, APP2 (ICC color profile), quantization/Huffman tables, and scan data intact.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Not a valid JPEG file.');
  }

  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  let pos = 2;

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

    // EOI (0xD9): copy and finish.
    if (marker === 0xd9) {
      kept.push(bytes.subarray(markerStart, pos));
      break;
    }

    // SOS (0xDA): scan data runs until end of stream; copy verbatim.
    if (marker === 0xda) {
      kept.push(bytes.subarray(markerStart));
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
    if (!JPEG_STRIP_MARKERS.has(marker)) {
      kept.push(bytes.subarray(markerStart, segEnd));
    }
    pos = segEnd;
  }

  return concatChunks(kept);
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
