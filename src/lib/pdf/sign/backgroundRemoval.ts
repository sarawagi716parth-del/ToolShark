/**
 * Removes bright white/off-white background pixels by setting alpha = 0 for any pixel
 * whose perceptual brightness exceeds threshold (0-255, default 230).
 */
export function removeWhiteBackground(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  threshold = 230
): Uint8ClampedArray {
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
    throw new Error('Width and height must be positive integers.');
  }
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 255) {
    throw new Error('Threshold must be between 0 and 255.');
  }
  const pixelBytes = width * height * 4;
  if (rgba.length < pixelBytes) {
    throw new Error('Pixel buffer is smaller than width * height * 4.');
  }

  const out = new Uint8ClampedArray(pixelBytes);
  out.set(rgba.subarray(0, pixelBytes));

  for (let i = 0; i < pixelBytes; i += 4) {
    const a = out[i + 3];
    if (a === 0) continue;
    const brightness = 0.299 * out[i] + 0.587 * out[i + 1] + 0.114 * out[i + 2];
    if (brightness > threshold) {
      out[i + 3] = 0;
    }
  }

  return out;
}

export interface PixelBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Finds the tight bounding box around non-transparent pixels, expanded by padding.
 */
export function findNonTransparentBounds(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  padding = 8
): PixelBounds | null {
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
    return null;
  }
  const pad = Number.isFinite(padding) && padding >= 0 ? Math.floor(padding) : 0;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      if ((rgba[rowStart + x * 4 + 3] ?? 0) > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const right = Math.min(width, maxX + 1 + pad);
  const bottom = Math.min(height, maxY + 1 + pad);

  return {
    x,
    y,
    width: right - x,
    height: bottom - y,
  };
}
