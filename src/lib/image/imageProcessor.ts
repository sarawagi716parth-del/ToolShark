import {
  computeCropToFillRect,
  computeFitInsideRect,
  computePercentageDimensions,
  type ResizeFitMode,
} from './resizeMath';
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

interface DecodedSource {
  width: number;
  height: number;
  drawTo: (
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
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

async function decodeImageSource(blob: Blob): Promise<DecodedSource> {
  if (typeof createImageBitmap === 'function') {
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

async function renderCanvasBlob(
  width: number,
  height: number,
  outputMime: OutputImageMime,
  quality: number | undefined,
  fillWhite: boolean,
  draw: (ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D) => void
): Promise<Blob> {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context.');
    if (fillWhite) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    draw(ctx);
    return canvas.convertToBlob({
      type: outputMime,
      quality: outputMime === 'image/png' ? undefined : quality,
    });
  }

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context.');
    if (fillWhite) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    draw(ctx);
    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to encode image.'));
        },
        outputMime,
        outputMime === 'image/png' ? undefined : quality
      );
    });
  }

  throw new Error('Canvas API is unavailable.');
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
      const blob = await renderCanvasBlob(
        source.width,
        source.height,
        request.outputMime,
        quality,
        fillWhite,
        (ctx) =>
          source.drawTo(
            ctx,
            0,
            0,
            source.width,
            source.height,
            0,
            0,
            source.width,
            source.height
          )
      );
      onProgress?.(100);
      return { blob, width: source.width, height: source.height };
    }

    if (request.op === 'compressToTarget') {
      const origMime = request.fileType || request.file.type || '';
      if (
        isAlreadyUnderTarget(
          request.file.size,
          origMime,
          request.outputMime,
          request.targetKB
        )
      ) {
        onProgress?.(100);
        return {
          blob: request.file,
          width: source.width,
          height: source.height,
          note: `Already under ${request.targetKB} KB`,
        };
      }

      const fillWhite = request.outputMime === 'image/jpeg';
      let bestBlob: Blob | null = null;
      let bestKey = '';
      let bestWidth = source.width;
      let bestHeight = source.height;
      const cache = new Map<string, { blob: Blob; w: number; h: number }>();

      const encodeAt = async (quality: number, scale: number) => {
        const key = `${quality.toFixed(6)}|${scale.toFixed(6)}`;
        const cached = cache.get(key);
        if (cached) return cached.blob.size;

        const w = Math.max(1, Math.round(source.width * scale));
        const h = Math.max(1, Math.round(source.height * scale));
        const blob = await renderCanvasBlob(
          w,
          h,
          request.outputMime,
          quality,
          fillWhite,
          (ctx) =>
            source.drawTo(ctx, 0, 0, source.width, source.height, 0, 0, w, h)
        );
        cache.set(key, { blob, w, h });
        return blob.size;
      };

      const winner = await findTargetSizeParams({
        targetKB: request.targetKB,
        width: source.width,
        height: source.height,
        encode: encodeAt,
      });

      bestKey = `${winner.quality.toFixed(6)}|${winner.scale.toFixed(6)}`;
      const hit = cache.get(bestKey);
      if (hit) {
        bestBlob = hit.blob;
        bestWidth = hit.w;
        bestHeight = hit.h;
      } else {
        bestWidth = Math.max(1, Math.round(source.width * winner.scale));
        bestHeight = Math.max(1, Math.round(source.height * winner.scale));
        bestBlob = await renderCanvasBlob(
          bestWidth,
          bestHeight,
          request.outputMime,
          winner.quality,
          fillWhite,
          (ctx) =>
            source.drawTo(
              ctx,
              0,
              0,
              source.width,
              source.height,
              0,
              0,
              bestWidth,
              bestHeight
            )
        );
      }

      onProgress?.(100);
      return { blob: bestBlob, width: bestWidth, height: bestHeight };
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
      const blob = await renderCanvasBlob(
        targetW,
        targetH,
        request.outputMime,
        request.quality ?? 0.92,
        fillWhite,
        (ctx) =>
          source.drawTo(
            ctx,
            baseRect.sx,
            baseRect.sy,
            baseRect.sw,
            baseRect.sh,
            baseRect.dx,
            baseRect.dy,
            baseRect.dw,
            baseRect.dh
          )
      );
      onProgress?.(100);
      return { blob, width: targetW, height: targetH };
    }

    // With maxTargetKB set, reuse findTargetSizeParams on the resized geometry.
    const cache = new Map<string, { blob: Blob; w: number; h: number }>();
    const encodeResized = async (quality: number, scale: number) => {
      const key = `${quality.toFixed(6)}|${scale.toFixed(6)}`;
      const cached = cache.get(key);
      if (cached) return cached.blob.size;

      const w = Math.max(1, Math.round(targetW * scale));
      const h = Math.max(1, Math.round(targetH * scale));
      const rect =
        request.fitMode === 'crop'
          ? computeCropToFillRect(source.width, source.height, w, h)
          : computeFitInsideRect(source.width, source.height, w, h);

      const blob = await renderCanvasBlob(
        w,
        h,
        request.outputMime,
        quality,
        fillWhite,
        (ctx) =>
          source.drawTo(
            ctx,
            rect.sx,
            rect.sy,
            rect.sw,
            rect.sh,
            rect.dx,
            rect.dy,
            rect.dw,
            rect.dh
          )
      );
      cache.set(key, { blob, w, h });
      return blob.size;
    };

    const winner = await findTargetSizeParams({
      targetKB: request.maxTargetKB,
      width: targetW,
      height: targetH,
      encode: encodeResized,
    });

    const hit = cache.get(`${winner.quality.toFixed(6)}|${winner.scale.toFixed(6)}`);
    if (!hit) {
      throw new Error('Failed to retrieve resized output.');
    }
    onProgress?.(100);
    return {
      blob: hit.blob,
      width: hit.w,
      height: hit.h,
      note:
        winner.scale < 1
          ? `Scaled down to ${hit.w}x${hit.h} px to fit under ${request.maxTargetKB} KB`
          : undefined,
    };
  } finally {
    source.close();
  }
}
