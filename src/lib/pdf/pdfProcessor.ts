import { createBrowserImageCodec } from './compress/canvasCodec';
import { compressPdf } from './compress/compressPdf';
import type { CompressPdfOptions, CompressPdfResult } from './compress/types';
import { buildPdfFromImages, type ImagesToPdfOptions } from './imagesToPdf';
import { mergePdfs } from './merge';
import { rotatePdfPages } from './rotate';
import {
  applySignaturesToPdf,
  type DatePlacementSpec,
  type SignaturePlacementSpec,
} from './sign/signPdf';
import { extractPagesToPdf, splitPdfByGroups } from './split';

export type PdfWorkerOp =
  | {
      op: 'merge';
      files: ArrayBuffer[];
    }
  | {
      op: 'extract';
      file: ArrayBuffer;
      pages: number[];
    }
  | {
      op: 'splitGroups';
      file: ArrayBuffer;
      groups: number[][];
    }
  | {
      op: 'rotate';
      file: ArrayBuffer;
      deltas: number[];
    }
  | {
      op: 'imagesToPdf';
      images: Array<{ kind: 'jpg' | 'png'; buffer: ArrayBuffer }>;
      options: ImagesToPdfOptions;
    }
  | {
      op: 'compress';
      file: ArrayBuffer;
      options: CompressPdfOptions;
    }
  | {
      op: 'sign';
      file: ArrayBuffer;
      images: ArrayBuffer[];
      signatures: SignaturePlacementSpec[];
      dates: DatePlacementSpec[];
    };

export type PdfProcessResult =
  | {
      op: 'merge' | 'extract' | 'rotate' | 'imagesToPdf' | 'sign';
      data: ArrayBuffer;
    }
  | {
      op: 'splitGroups';
      files: ArrayBuffer[];
    }
  | {
      op: 'compress';
      data: ArrayBuffer;
      result: Omit<CompressPdfResult, 'bytes'>;
    };

function toExactArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  if (bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength) {
    return bytes.buffer as ArrayBuffer;
  }
  return bytes.slice().buffer;
}

/**
 * Executes a PDF worker operation using pure pdf-lib modules.
 */
export async function processPdfOp(
  op: PdfWorkerOp,
  onProgress?: (current: number, total: number) => void
): Promise<PdfProcessResult> {
  switch (op.op) {
    case 'merge': {
      const merged = await mergePdfs(op.files);
      return { op: 'merge', data: toExactArrayBuffer(merged) };
    }
    case 'extract': {
      const extracted = await extractPagesToPdf(op.file, op.pages);
      return { op: 'extract', data: toExactArrayBuffer(extracted) };
    }
    case 'splitGroups': {
      const splitFiles = await splitPdfByGroups(op.file, op.groups);
      return {
        op: 'splitGroups',
        files: splitFiles.map(toExactArrayBuffer),
      };
    }
    case 'rotate': {
      const rotated = await rotatePdfPages(op.file, op.deltas);
      return { op: 'rotate', data: toExactArrayBuffer(rotated) };
    }
    case 'imagesToPdf': {
      const prepared = op.images.map((item) => ({
        kind: item.kind,
        bytes: new Uint8Array(item.buffer),
      }));
      const created = await buildPdfFromImages(prepared, op.options);
      return { op: 'imagesToPdf', data: toExactArrayBuffer(created) };
    }
    case 'compress': {
      const codec = createBrowserImageCodec();
      const res = await compressPdf(op.file, op.options, codec, onProgress);
      const { bytes, ...meta } = res;
      return {
        op: 'compress',
        data: toExactArrayBuffer(bytes),
        result: meta,
      };
    }
    case 'sign': {
      const signed = await applySignaturesToPdf(op.file, {
        images: op.images.map((buf) => new Uint8Array(buf)),
        signatures: op.signatures,
        dates: op.dates,
      });
      return {
        op: 'sign',
        data: toExactArrayBuffer(signed),
      };
    }
  }
}
