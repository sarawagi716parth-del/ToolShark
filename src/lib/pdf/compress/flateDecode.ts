import { inflateSync, unzlibSync } from 'fflate';

function decompressFlateBytes(bytes: Uint8Array): Uint8Array {
  try {
    return unzlibSync(bytes);
  } catch {
    return inflateSync(bytes);
  }
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function unfilterPngScanline(
  filterType: number,
  filtered: Uint8Array,
  filteredOffset: number,
  rowBytes: number,
  bpp: number,
  prevRow: Uint8Array | null,
  outRow: Uint8Array
): void {
  for (let x = 0; x < rowBytes; x += 1) {
    const rawByte = filtered[filteredOffset + x] ?? 0;
    const left = x >= bpp ? outRow[x - bpp] : 0;
    const up = prevRow ? prevRow[x] : 0;
    const upLeft = x >= bpp && prevRow ? prevRow[x - bpp] : 0;

    let recon: number;
    switch (filterType) {
      case 0: // None
        recon = rawByte;
        break;
      case 1: // Sub
        recon = rawByte + left;
        break;
      case 2: // Up
        recon = rawByte + up;
        break;
      case 3: // Average
        recon = rawByte + Math.floor((left + up) / 2);
        break;
      case 4: // Paeth
        recon = rawByte + paethPredictor(left, up, upLeft);
        break;
      default:
        throw new Error(`Unsupported PNG scanline filter type: ${filterType}`);
    }
    outRow[x] = recon & 0xff;
  }
}

function writeRowToRgba(
  srcRow: Uint8Array,
  srcOffset: number,
  rgba: Uint8ClampedArray,
  rowIdx: number,
  width: number,
  colors: number
): void {
  let outOffset = rowIdx * width * 4;
  if (colors === 1) {
    for (let x = 0; x < width; x += 1) {
      const g = srcRow[srcOffset + x] ?? 0;
      rgba[outOffset] = g;
      rgba[outOffset + 1] = g;
      rgba[outOffset + 2] = g;
      rgba[outOffset + 3] = 255;
      outOffset += 4;
    }
    return;
  }
  for (let x = 0; x < width; x += 1) {
    const px = srcOffset + x * 3;
    rgba[outOffset] = srcRow[px] ?? 0;
    rgba[outOffset + 1] = srcRow[px + 1] ?? 0;
    rgba[outOffset + 2] = srcRow[px + 2] ?? 0;
    rgba[outOffset + 3] = 255;
    outOffset += 4;
  }
}

/**
 * Inflates a PDF /FlateDecode 8-bpc image stream (grayscale or RGB), undoing PNG
 * predictors 10-15 when specified, and returns tightly packed RGBA pixel data.
 */
export function decodeFlateImage(
  bytes: Uint8Array,
  width: number,
  height: number,
  colors: number,
  predictor = 1,
  columns = width
): Uint8ClampedArray {
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
    throw new Error('Image width and height must be positive integers.');
  }
  if (colors !== 1 && colors !== 3) {
    throw new Error(`Unsupported component count (${colors}); expected 1 or 3.`);
  }
  if (!Number.isInteger(columns) || columns < width) {
    throw new Error('Columns must be at least image width.');
  }
  if (predictor !== 1 && (predictor < 10 || predictor > 15)) {
    throw new Error(`Unsupported Flate predictor (${predictor}).`);
  }

  const raw = decompressFlateBytes(bytes);
  const rgba = new Uint8ClampedArray(width * height * 4);
  const rowPixelBytes = columns * colors;

  if (predictor === 1) {
    const needed = height * rowPixelBytes;
    if (raw.length < needed) {
      throw new Error('Flate image stream is shorter than expected.');
    }
    for (let y = 0; y < height; y += 1) {
      writeRowToRgba(raw, y * rowPixelBytes, rgba, y, width, colors);
    }
    return rgba;
  }

  // PNG predictors 10-15 prepend a 1-byte filter type to every scanline
  const stride = rowPixelBytes + 1;
  const needed = height * stride;
  if (raw.length < needed) {
    throw new Error('Flate PNG-predicted image stream is shorter than expected.');
  }

  let prevRow: Uint8Array | null = null;
  let currRow = new Uint8Array(rowPixelBytes);

  for (let y = 0; y < height; y += 1) {
    const lineStart = y * stride;
    const filterType = raw[lineStart];
    unfilterPngScanline(
      filterType,
      raw,
      lineStart + 1,
      rowPixelBytes,
      colors,
      prevRow,
      currRow
    );
    writeRowToRgba(currRow, 0, rgba, y, width, colors);

    // Swap buffers cleanly for next row's Up/Average/Paeth references
    if (!prevRow) {
      prevRow = new Uint8Array(rowPixelBytes);
    }
    prevRow.set(currRow);
  }

  return rgba;
}
