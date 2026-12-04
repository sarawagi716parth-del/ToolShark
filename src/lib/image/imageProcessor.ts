import {
  computeCropToFillRect,
  computeDownscaleSteps,
  computeFitInsideRect,
  computePercentageDimensions,
  type DrawRect,
  type ResizeFitMode,
} from './resizeMath';
import { stripJpegMetadata, stripPngMetadata } from './stripMetadata';
import { findTargetSizeParams, isAlreadyUnderTarget } from './targetSize';

export type OutputImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export type ImageWorkerOp =
  | {
      op: 'encode';
      file: Blob;
      fileType?: string;
      outputMime: OutputImageMime;
      quality?: number;
    }
  | {
      op: 'compressToTarget';
      file: Blob;
      fileType?: string;
      targetKB: number;
      outputMime: 'image/jpeg' | 'image/webp';
    }
  | {
      op: 'resize';
      file: Blob;
      fileType?: string;
      mode: 'pixels' | 'percent' | 'preset';
      width?: number;
      height?: number;
      percent?: number;
      fitMode: ResizeFitMode;
      outputMime: OutputImageMime;
      quality?: number;
      maxTargetKB?: number;
    };

export interface ImageProcessResult {
  blob: Blob;
  width: number;
  height: number;
  note?: string;
}

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

interface DecodedSource {
  width: number;
  height: number;
  drawTo: (
    ctx: AnyContext,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number
  ) => void;
  close: () => void;
}

function createWorkingCanvas(width: number, height: number): {
  canvas: AnyCanvas;
  ctx: AnyContext;
} {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context.');
    return { canvas, ctx };
  }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context.');
    return { canvas, ctx };
  }
  throw new Error('Canvas API is unavailable.');
}

function configureHighQualitySmoothing(ctx: AnyContext) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
}

function releaseWorkingCanvas(canvas: AnyCanvas) {
  canvas.width = 0;
  canvas.height = 0;
}

async function canvasToBlob(
  canvas: AnyCanvas,
  outputMime: OutputImageMime,
  quality: number | undefined
): Promise<Blob> {
  const q = outputMime === 'image/png' ? undefined : quality;
  if (typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({ type: outputMime, quality: q });
  }
  const htmlCanvas = canvas as HTMLCanvasElement;
  return new Promise<Blob>((resolve, reject) => {
    htmlCanvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode image.'));
      },
      outputMime,
      q
    );
  });
}

async function decodeImageSource(blob: Blob): Promise<DecodedSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob, {
        imageOrientation: 'from-image',
      });
      return {
        width: bitmap.width,
        height: bitmap.height,
        drawTo: (ctx, sx, sy, sw, sh, dx, dy, dw, dh) => {
          ctx.drawImage(bitmap, sx, sy, sw, sh, dx, dy, dw, dh);
        },
        close: () => bitmap.close(),
      };
    } catch (err) {
      if (typeof Image === 'undefined' || typeof URL === 'undefined') {
        throw err;
      }
      // Fall through to HTMLImageElement decoding if createImageBitmap fails on main thread.
    }
  }

  if (typeof Image !== 'undefined' && typeof URL !== 'undefined') {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode this image file.'));
        el.src = url;
      });
      return {
        width: img.naturalWidth,
        height: img.naturalHeight,
        drawTo: (ctx, sx, sy, sw, sh, dx, dy, dw, dh) => {
          ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
        },
        close: () => {},
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  throw new Error('Browser does not support decoding images.');
}

async function renderRectToBlob(
  source: DecodedSource,
  canvasWidth: number,
  canvasHeight: number,
  rect: DrawRect,
  outputMime: OutputImageMime,
  quality: number | undefined,
  fillWhite: boolean
): Promise<Blob> {
  const steps = computeDownscaleSteps(rect.sw, rect.sh, rect.dw, rect.dh);

  const { canvas: finalCanvas, ctx: finalCtx } = createWorkingCanvas(
    canvasWidth,
    canvasHeight
  );
  configureHighQualitySmoothing(finalCtx);
  if (fillWhite) {
    finalCtx.fillStyle = '#ffffff';
    finalCtx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  if (steps.length === 1) {
    source.drawTo(
      finalCtx,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      rect.dx,
      rect.dy,
      rect.dw,
      rect.dh
    );
    try {
      return await canvasToBlob(finalCanvas, outputMime, quality);
    } finally {
      releaseWorkingCanvas(finalCanvas);
    }
  }

  let prevCanvas: AnyCanvas | null = null;
  try {
    // Draw intermediate halving steps (exclude final step which renders into finalCanvas).
    for (let i = 0; i < steps.length - 1; i++) {
      const step = steps[i];
      const { canvas: stepCanvas, ctx: stepCtx } = createWorkingCanvas(
        step.width,
        step.height
      );
      configureHighQualitySmoothing(stepCtx);

      if (i === 0) {
        source.drawTo(
          stepCtx,
          rect.sx,
          rect.sy,
          rect.sw,
          rect.sh,
          0,
          0,
          step.width,
          step.height
        );
      } else if (prevCanvas) {
        stepCtx.drawImage(
          prevCanvas,
          0,
          0,
          prevCanvas.width,
          prevCanvas.height,
          0,
          0,
          step.width,
          step.height
        );
        releaseWorkingCanvas(prevCanvas);
      }
      prevCanvas = stepCanvas;
    }

    if (prevCanvas) {
      finalCtx.drawImage(
        prevCanvas,
        0,
        0,
        prevCanvas.width,
        prevCanvas.height,
        rect.dx,
        rect.dy,
        rect.dw,
        rect.dh
      );
      releaseWorkingCanvas(prevCanvas);
      prevCanvas = null;
    }

    return await canvasToBlob(finalCanvas, outputMime, quality);
  } finally {
    if (prevCanvas) releaseWorkingCanvas(prevCanvas);
    releaseWorkingCanvas(finalCanvas);
  }
}

export async function processImageOp(
  request: ImageWorkerOp,
  onProgress?: (progress: number) => void
): Promise<ImageProcessResult> {
  onProgress?.(10);
  const source = await decodeImageSource(request.file);

  try {
    if (request.op === 'encode') {
      const quality = request.quality ?? 0.9;
      const fillWhite = request.outputMime === 'image/jpeg';
      const blob = await renderRectToBlob(
        source,
        source.width,
        source.height,
        {
          sx: 0,
          sy: 0,
          sw: source.width,
          sh: source.height,
          dx: 0,
          dy: 0,
          dw: source.width,
          dh: source.height,
        },
        request.outputMime,
        quality,
        fillWhite
      );
      onProgress?.(100);
      return { blob, width: source.width, height: source.height };
    }

    if (request.op === 'compressToTarget') {
      const origMime = (request.fileType || request.file.type || '').toLowerCase();
      if (
        isAlreadyUnderTarget(
          request.file.size,
          origMime,
          request.outputMime,
          request.targetKB
        )
      ) {
        let cleanedBlob: Blob | null = null;
        if (origMime === 'image/jpeg') {
          const bytes = new Uint8Array(await request.file.arrayBuffer());
          const stripped = stripJpegMetadata(bytes).bytes;
          const copy = new Uint8Array(stripped.byteLength);
          copy.set(stripped);
          cleanedBlob = new Blob([copy], { type: 'image/jpeg' });
        } else if (origMime === 'image/png') {
          const bytes = new Uint8Array(await request.file.arrayBuffer());
          const stripped = stripPngMetadata(bytes);
          const copy = new Uint8Array(stripped.byteLength);
          copy.set(stripped);
          cleanedBlob = new Blob([copy], { type: 'image/png' });
        } else {
          // Re-encode WebP at high quality to ensure metadata is stripped.
          const candidate = await renderRectToBlob(
            source,
            source.width,
            source.height,
            {
              sx: 0,
              sy: 0,
              sw: source.width,
              sh: source.height,
              dx: 0,
              dy: 0,
              dw: source.width,
              dh: source.height,
            },
            request.outputMime,
            0.95,
            false
          );
          if (candidate.size <= request.targetKB * 1000) {
            cleanedBlob = candidate;
          }
        }

        if (cleanedBlob && cleanedBlob.size <= request.targetKB * 1000) {
          onProgress?.(100);
          return {
            blob: cleanedBlob,
            width: source.width,
            height: source.height,
            note: `Already under ${request.targetKB} KB (metadata removed)`,
          };
        }
      }

      const fillWhite = request.outputMime === 'image/jpeg';
      const targetBytes = Math.floor(request.targetKB * 1000);
      let bestMatch: {
        blob: Blob;
        w: number;
        h: number;
        scale: number;
        quality: number;
      } | null = null;

      const encodeAt = async (quality: number, scale: number) => {
        const w = Math.max(1, Math.round(source.width * scale));
        const h = Math.max(1, Math.round(source.height * scale));
        const blob = await renderRectToBlob(
          source,
          w,
          h,
          {
            sx: 0,
            sy: 0,
            sw: source.width,
            sh: source.height,
            dx: 0,
            dy: 0,
            dw: w,
            dh: h,
          },
          request.outputMime,
          quality,
          fillWhite
        );
        if (blob.size <= targetBytes) {
          const isBetter =
            bestMatch === null ||
            scale > bestMatch.scale + 1e-9 ||
            (Math.abs(scale - bestMatch.scale) <= 1e-9 &&
              quality > bestMatch.quality);
          if (isBetter) {
            bestMatch = { blob, w, h, scale, quality };
          }
        }
        return blob.size;
      };

      const winner = await findTargetSizeParams({
        targetKB: request.targetKB,
        width: source.width,
        height: source.height,
        encode: encodeAt,
      });

      const resolved = bestMatch as {
        blob: Blob;
        w: number;
        h: number;
        scale: number;
        quality: number;
      } | null;

      if (!resolved) {
        const fallbackW = Math.max(1, Math.round(source.width * winner.scale));
        const fallbackH = Math.max(1, Math.round(source.height * winner.scale));
        const blob = await renderRectToBlob(
          source,
          fallbackW,
          fallbackH,
          {
            sx: 0,
            sy: 0,
            sw: source.width,
            sh: source.height,
            dx: 0,
            dy: 0,
            dw: fallbackW,
            dh: fallbackH,
          },
          request.outputMime,
          winner.quality,
          fillWhite
        );
        onProgress?.(100);
        return { blob, width: fallbackW, height: fallbackH };
      }

      onProgress?.(100);
      return { blob: resolved.blob, width: resolved.w, height: resolved.h };
    }

    // op === 'resize'
    let targetW: number;
    let targetH: number;
    if (request.mode === 'percent') {
      const dims = computePercentageDimensions(
        source.width,
        source.height,
        request.percent ?? 100
      );
      targetW = dims.width;
      targetH = dims.height;
    } else {
      targetW = Math.max(1, Math.round(request.width ?? source.width));
      targetH = Math.max(1, Math.round(request.height ?? source.height));
    }

    const baseRect =
      request.fitMode === 'crop'
        ? computeCropToFillRect(source.width, source.height, targetW, targetH)
        : computeFitInsideRect(source.width, source.height, targetW, targetH);

    const fillWhite =
      request.outputMime === 'image/jpeg' || request.fitMode === 'fit';

    if (!request.maxTargetKB) {
      const blob = await renderRectToBlob(
        source,
        targetW,
        targetH,
        baseRect,
        request.outputMime,
        request.quality ?? 0.92,
        fillWhite
      );
      onProgress?.(100);
      return { blob, width: targetW, height: targetH };
    }

    const targetBytes = Math.floor(request.maxTargetKB * 1000);
    let bestMatch: {
      blob: Blob;
      w: number;
      h: number;
      scale: number;
      quality: number;
    } | null = null;

    const encodeResized = async (quality: number, scale: number) => {
      const w = Math.max(1, Math.round(targetW * scale));
      const h = Math.max(1, Math.round(targetH * scale));
      const rect =
        request.fitMode === 'crop'
          ? computeCropToFillRect(source.width, source.height, w, h)
          : computeFitInsideRect(source.width, source.height, w, h);

      const blob = await renderRectToBlob(
        source,
        w,
        h,
        rect,
        request.outputMime,
        quality,
        fillWhite
      );
      if (blob.size <= targetBytes) {
        const isBetter =
          bestMatch === null ||
          scale > bestMatch.scale + 1e-9 ||
          (Math.abs(scale - bestMatch.scale) <= 1e-9 &&
            quality > bestMatch.quality);
        if (isBetter) {
          bestMatch = { blob, w, h, scale, quality };
        }
      }
      return blob.size;
    };

    const winner = await findTargetSizeParams({
      targetKB: request.maxTargetKB,
      width: targetW,
      height: targetH,
      encode: encodeResized,
    });

    const resolved = bestMatch as {
      blob: Blob;
      w: number;
      h: number;
      scale: number;
      quality: number;
    } | null;

    if (!resolved) {
      throw new Error('Failed to retrieve resized output.');
    }

    onProgress?.(100);
    return {
      blob: resolved.blob,
      width: resolved.w,
      height: resolved.h,
      note:
        winner.scale < 1
          ? `Scaled down to ${resolved.w}x${resolved.h} px to fit under ${request.maxTargetKB} KB`
          : undefined,
    };
  } finally {
    source.close();
  }
}
