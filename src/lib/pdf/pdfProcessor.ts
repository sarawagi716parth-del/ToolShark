import { buildPdfFromImages, type ImagesToPdfOptions } from './imagesToPdf';
import { mergePdfs } from './merge';
import { rotatePdfPages } from './rotate';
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
    };

export type PdfProcessResult =
  | {
      op: 'merge' | 'extract' | 'rotate' | 'imagesToPdf';
      data: ArrayBuffer;
    }
  | {
      op: 'splitGroups';
      files: ArrayBuffer[];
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
export async function processPdfOp(op: PdfWorkerOp): Promise<PdfProcessResult> {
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
  }
}
