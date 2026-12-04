import { inflateSync, unzlibSync } from 'fflate';

/**
 * Inflates zlib-wrapped or raw Deflate PDF stream bytes.
 */
export function decodeFlateStream(bytes: Uint8Array): Uint8Array {
  try {
    return unzlibSync(bytes);
  } catch {
    return inflateSync(bytes);
  }
}

/**
 * Decodes PDF /ASCII85Decode stream bytes (ignoring whitespace, handling 'z' zero runs
 * and '~>' end-of-data markers).
 */
export function decodeAscii85(bytes: Uint8Array): Uint8Array {
  const out: number[] = [];
  const tuple = [0, 0, 0, 0, 0];
  let count = 0;

  let i = 0;
  // Skip optional '<~' start delimiter if present
  if (bytes.length >= 2 && bytes[0] === 0x3c && bytes[1] === 0x7e) {
    i = 2;
  }

  for (; i < bytes.length; i += 1) {
    const ch = bytes[i];
    // Ignore ASCII whitespace
    if (
      ch === 0x20 ||
      ch === 0x09 ||
      ch === 0x0a ||
      ch === 0x0d ||
      ch === 0x0c ||
      ch === 0x00
    ) {
      continue;
    }

    // End of data marker '~>'
    if (ch === 0x7e) {
      let j = i + 1;
      while (
        j < bytes.length &&
        (bytes[j] === 0x20 ||
          bytes[j] === 0x09 ||
          bytes[j] === 0x0a ||
          bytes[j] === 0x0d ||
          bytes[j] === 0x0c)
      ) {
        j += 1;
      }
      if (bytes[j] === 0x3e) {
        break;
      }
      throw new Error('Invalid ASCII85 end marker.');
    }

    // 'z' shorthand for four zero bytes (only valid at tuple boundary)
    if (ch === 0x7a) {
      if (count !== 0) {
        throw new Error('Invalid ASCII85 "z" inside a partial group.');
      }
      out.push(0, 0, 0, 0);
      continue;
    }

    if (ch < 0x21 || ch > 0x75) {
      throw new Error(`Invalid ASCII85 byte: ${ch}`);
    }

    tuple[count] = ch - 33;
    count += 1;

    if (count === 5) {
      const value =
        ((tuple[0] * 85 + tuple[1]) * 85 + tuple[2]) * 7225 +
        tuple[3] * 85 +
        tuple[4];
      out.push(
        (value >>> 24) & 0xff,
        (value >>> 16) & 0xff,
        (value >>> 8) & 0xff,
        value & 0xff
      );
      count = 0;
    }
  }

  if (count === 1) {
    throw new Error('Invalid trailing single digit in ASCII85 stream.');
  }

  if (count > 1) {
    for (let k = count; k < 5; k += 1) {
      tuple[k] = 84; // pad with 'u' (84)
    }
    const value =
      ((tuple[0] * 85 + tuple[1]) * 85 + tuple[2]) * 7225 +
      tuple[3] * 85 +
      tuple[4];
    for (let k = 0; k < count - 1; k += 1) {
      out.push((value >>> (24 - k * 8)) & 0xff);
    }
  }

  return new Uint8Array(out);
}

function hexNibble(ch: number): number {
  if (ch >= 0x30 && ch <= 0x39) return ch - 0x30;
  if (ch >= 0x41 && ch <= 0x46) return ch - 0x41 + 10;
  if (ch >= 0x61 && ch <= 0x66) return ch - 0x61 + 10;
  return -1;
}

/**
 * Decodes PDF /ASCIIHexDecode stream bytes (ignoring whitespace, stopping at '>',
 * and padding an odd trailing digit with 0).
 */
export function decodeAsciiHex(bytes: Uint8Array): Uint8Array {
  const out: number[] = [];
  let highNibble = -1;

  for (let i = 0; i < bytes.length; i += 1) {
    const ch = bytes[i];
    if (
      ch === 0x20 ||
      ch === 0x09 ||
      ch === 0x0a ||
      ch === 0x0d ||
      ch === 0x0c ||
      ch === 0x00
    ) {
      continue;
    }
    if (ch === 0x3e) {
      break;
    }
    const nib = hexNibble(ch);
    if (nib < 0) {
      throw new Error(`Invalid ASCIIHex character code: ${ch}`);
    }
    if (highNibble < 0) {
      highNibble = nib;
    } else {
      out.push((highNibble << 4) | nib);
      highNibble = -1;
    }
  }

  if (highNibble >= 0) {
    out.push(highNibble << 4);
  }

  return new Uint8Array(out);
}
