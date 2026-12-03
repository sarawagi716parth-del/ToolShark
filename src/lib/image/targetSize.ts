export interface TargetSizeOptions {
  targetKB: number;
  width: number;
  height: number;
  encode: (quality: number, scale: number) => Promise<number>;
}

export interface TargetSizeResult {
  quality: number;
  scale: number;
  bytes: number;
}

const MIN_QUALITY = 0.05;
const MAX_QUALITY = 0.95;
const BINARY_SEARCH_STEPS = 8;
const MAX_SCALE_ATTEMPTS = 6;
const MIN_SHORTER_SIDE_PX = 50;

export function isAlreadyUnderTarget(
  originalBytes: number,
  originalMime: string,
  outputMime: string,
  targetKB: number
): boolean {
  if (!Number.isFinite(targetKB) || targetKB <= 0) return false;
  const targetBytes = targetKB * 1000;
  return (
    originalBytes <= targetBytes &&
    originalMime.toLowerCase() === outputMime.toLowerCase()
  );
}

/**
 * Finds the highest quality (0.05..0.95) and largest scale (down to 50px shorter side)
 * whose encoded size is at most targetKB * 1000 bytes.
 */
export async function findTargetSizeParams(
  options: TargetSizeOptions
): Promise<TargetSizeResult> {
  const { targetKB, width, height, encode } = options;
  if (!Number.isFinite(targetKB) || targetKB < 5 || targetKB > 5000) {
    throw new Error('Target size must be between 5 KB and 5000 KB.');
  }
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Image dimensions must be positive.');
  }

  const targetBytes = Math.floor(targetKB * 1000);
  const shorterSide = Math.min(width, height);
  let scale = 1.0;

  for (let attempt = 0; attempt <= MAX_SCALE_ATTEMPTS; attempt++) {
    const sizeAtMaxQ = await encode(MAX_QUALITY, scale);
    if (sizeAtMaxQ <= targetBytes) {
      return { quality: MAX_QUALITY, scale, bytes: sizeAtMaxQ };
    }

    const sizeAtMinQ = await encode(MIN_QUALITY, scale);
    if (sizeAtMinQ <= targetBytes) {
      let low = MIN_QUALITY;
      let high = MAX_QUALITY;
      let bestQuality = MIN_QUALITY;
      let bestBytes = sizeAtMinQ;

      for (let step = 0; step < BINARY_SEARCH_STEPS; step++) {
        const mid = (low + high) / 2;
        const size = await encode(mid, scale);
        if (size <= targetBytes) {
          bestQuality = mid;
          bestBytes = size;
          low = mid;
        } else {
          high = mid;
        }
      }

      return { quality: bestQuality, scale, bytes: bestBytes };
    }

    if (attempt === MAX_SCALE_ATTEMPTS) {
      break;
    }

    const currentShort = shorterSide * scale;
    if (currentShort <= MIN_SHORTER_SIDE_PX) {
      break;
    }

    const ratioScale = scale * Math.sqrt(targetBytes / sizeAtMinQ) * 0.95;
    const minAllowedScale = MIN_SHORTER_SIDE_PX / shorterSide;
    const nextScale = Math.max(minAllowedScale, Math.min(scale * 0.95, ratioScale));

    if (nextScale >= scale - 1e-6) {
      break;
    }
    scale = nextScale;
  }

  throw new Error(
    `Couldn't get this image under ${targetKB} KB. Try a larger target.`
  );
}
