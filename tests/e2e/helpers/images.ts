function readUint16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}

function isSofMarker(marker: number): boolean {
  return (
    (marker >= 0xc0 && marker <= 0xc3) ||
    (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) ||
    (marker >= 0xcd && marker <= 0xcf)
  );
}

export function jpegSize(bytes: Uint8Array): { width: number; height: number } {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Not a valid JPEG (missing SOI marker).');
  }

  let i = 2;
  while (i < bytes.length - 1) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }
    while (i + 1 < bytes.length && bytes[i + 1] === 0xff) {
      i += 1;
    }
    if (i + 1 >= bytes.length) break;

    const marker = bytes[i + 1];
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }

    if (i + 4 > bytes.length) break;
    const segLen = readUint16BE(bytes, i + 2);
    if (segLen < 2 || i + 2 + segLen > bytes.length) {
      throw new Error(`Invalid JPEG marker 0x${marker.toString(16)} length.`);
    }

    if (isSofMarker(marker)) {
      if (segLen < 7) {
        throw new Error('Truncated JPEG SOF marker.');
      }
      const height = readUint16BE(bytes, i + 5);
      const width = readUint16BE(bytes, i + 7);
      return { width, height };
    }

    i += 2 + segLen;
  }

  throw new Error('Could not find SOF dimensions in JPEG.');
}

export function pngSize(bytes: Uint8Array): { width: number; height: number } {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24) {
    throw new Error('File too small to be a PNG.');
  }
  for (let i = 0; i < sig.length; i += 1) {
    if (bytes[i] !== sig[i]) {
      throw new Error('Invalid PNG signature.');
    }
  }
  const chunkType = String.fromCharCode(
    bytes[12],
    bytes[13],
    bytes[14],
    bytes[15]
  );
  if (chunkType !== 'IHDR') {
    throw new Error(`Expected IHDR chunk, got ${chunkType}.`);
  }
  return {
    width: readUint32BE(bytes, 16),
    height: readUint32BE(bytes, 20),
  };
}

export function hasExifApp1(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return false;
  }

  let i = 2;
  while (i < bytes.length - 1) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }
    while (i + 1 < bytes.length && bytes[i + 1] === 0xff) {
      i += 1;
    }
    if (i + 1 >= bytes.length) break;

    const marker = bytes[i + 1];
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      i += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) {
      break;
    }
    if (i + 4 > bytes.length) break;
    const segLen = readUint16BE(bytes, i + 2);
    if (segLen < 2 || i + 2 + segLen > bytes.length) break;

    if (
      marker === 0xe1 &&
      segLen >= 8 &&
      bytes[i + 4] === 0x45 && // E
      bytes[i + 5] === 0x78 && // x
      bytes[i + 6] === 0x69 && // i
      bytes[i + 7] === 0x66 && // f
      bytes[i + 8] === 0x00 &&
      bytes[i + 9] === 0x00
    ) {
      return true;
    }

    i += 2 + segLen;
  }

  return false;
}

export function endsAtEoi(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 2 &&
    bytes[bytes.length - 2] === 0xff &&
    bytes[bytes.length - 1] === 0xd9
  );
}
