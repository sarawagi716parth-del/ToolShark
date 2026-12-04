import { computeDownscaleSteps } from '../../image/resizeMath';
import { stripJpegMetadata } from '../../image/stripMetadata';
import type {
  DecodedRasterImage,
  EncodedJpegResult,
  ImageCodec,
} from './types';

/**
 * Strips EXIF/APP1 (and other metadata segments) from a PDF JPEG stream before decoding
 * so browsers never apply EXIF orientation or ICC profiles that PDF viewers ignore.
 */
export function prepareJpegForDecode(bytes: Uint8Array): Uint8Array {
  return stripJpegMetadata(bytes).bytes;
}

interface CanvasBitmapHandle extends DecodedRasterImage {
  bitmap: ImageBitmap;
}

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

function createCanvas(width: number, height: number): {
  canvas: AnyCanvas;
  ctx: AnyContext;
} {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D OffscreenCanvas context.');
    return { canvas, ctx };
  }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context.');
    return { canvas, ctx };
  }
  throw new Error('Canvas encoding is unavailable in this environment.');
}

async function canvasToJpegBytes(
  canvas: AnyCanvas,
  quality: number
): Promise<Uint8Array> {
  if ('convertToBlob' in canvas) {
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    return new Uint8Array(await blob.arrayBuffer());
  }
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality);
  });
  if (!blob) throw new Error('Failed to encode canvas as JPEG.');
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Inspects a JPEG stream's SOF0/SOF1/SOF2 frame header to determine component count (1 vs 3).
 */
export function detectJpegComponentCount(bytes: Uint8Array): 1 | 3 {
  let pos = 2;
  while (pos + 4 < bytes.length) {
    if (bytes[pos] !== 0xff) break;
    const marker = bytes[pos + 1];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (pos + 9 < bytes.length) {
        return bytes[pos + 9] === 1 ? 1 : 3;
      }
      break;
    }
    const segLen = (bytes[pos + 2] << 8) | bytes[pos + 3];
    if (segLen < 2) break;
    pos += 2 + segLen;
  }
  return 3;
}

/**
 * Browser canvas-based ImageCodec using OffscreenCanvas (with main-thread <canvas> fallback)
 * and stepped halving downscaling for crisp scans.
 */
export function createBrowserImageCodec(): ImageCodec {
  return {
    async decodeJpeg(bytes: Uint8Array, gray: boolean): Promise<DecodedRasterImage> {
      const prepared = prepareJpegForDecode(bytes);
      const copy = new Uint8Array(prepared.byteLength);
      copy.set(prepared);
      const bitmap = await createImageBitmap(
        new Blob([copy], { type: 'image/jpeg' }),
        { colorSpaceConversion: 'none' }
      );
      return {
        width: bitmap.width,
        height: bitmap.height,
        gray,
        bitmap,
        dispose() {
          bitmap.close();
        },
      } as CanvasBitmapHandle;
    },

    async decodeRgba(
      rgba: Uint8ClampedArray,
      width: number,
      height: number,
      gray: boolean
    ): Promise<DecodedRasterImage> {
      const safeRgba = new Uint8ClampedArray(rgba.byteLength);
      safeRgba.set(rgba);
      const imageData = new ImageData(safeRgba, width, height);
      const bitmap = await createImageBitmap(imageData, {
        colorSpaceConversion: 'none',
      });
      return {
        width: bitmap.width,
        height: bitmap.height,
        gray,
        bitmap,
        dispose() {
          bitmap.close();
        },
      } as CanvasBitmapHandle;
    },

    async encodeJpeg(
      image: DecodedRasterImage,
      maxDimension: number,
      quality: number
    ): Promise<EncodedJpegResult> {
      const handle = image as CanvasBitmapHandle;
      const longer = Math.max(handle.width, handle.height);
      const ratio = longer > maxDimension ? maxDimension / longer : 1;
      const dstW = Math.max(1, Math.round(handle.width * ratio));
      const dstH = Math.max(1, Math.round(handle.height * ratio));

      const steps = computeDownscaleSteps(handle.width, handle.height, dstW, dstH);
      let currentSource: CanvasImageSource = handle.bitmap;
      let tempCanvas: AnyCanvas | null = null;

      try {
        for (const step of steps) {
          const { canvas, ctx } = createCanvas(step.width, step.height);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, step.width, step.height);
          ctx.drawImage(currentSource, 0, 0, step.width, step.height);

          if (tempCanvas) {
            tempCanvas.width = 0;
            tempCanvas.height = 0;
          }
          tempCanvas = canvas;
          currentSource = canvas;
        }

        if (!tempCanvas) {
          throw new Error('Failed to create downscale canvas.');
        }
        const bytes = await canvasToJpegBytes(tempCanvas, quality);
        return {
          bytes,
          width: dstW,
          height: dstH,
          components: detectJpegComponentCount(bytes),
        };
      } finally {
        if (tempCanvas) {
          tempCanvas.width = 0;
          tempCanvas.height = 0;
        }
      }
    },
  };
}
