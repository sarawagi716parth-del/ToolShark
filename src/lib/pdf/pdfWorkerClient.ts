import type {
  PdfWorkerRequestMessage,
  PdfWorkerResponseMessage,
} from '../../workers/pdf.worker';
import {
  type PdfProcessResult,
  type PdfWorkerOp,
  processPdfOp,
} from './pdfProcessor';

let sharedWorker: Worker | null = null;
let jobCounter = 0;
let queueTail: Promise<void> = Promise.resolve();

function getWorker(op: PdfWorkerOp): Worker | null {
  if (typeof Worker === 'undefined') {
    return null;
  }
  if (op.op === 'compress' && typeof OffscreenCanvas === 'undefined') {
    return null;
  }
  if (!sharedWorker) {
    try {
      sharedWorker = new Worker(
        new URL('../../workers/pdf.worker.ts', import.meta.url),
        { type: 'module' }
      );
    } catch {
      sharedWorker = null;
      return null;
    }
  }
  return sharedWorker;
}

function collectRequestTransferables(op: PdfWorkerOp): Transferable[] {
  switch (op.op) {
    case 'merge':
      return op.files;
    case 'extract':
    case 'splitGroups':
    case 'rotate':
    case 'compress':
      return [op.file];
    case 'sign':
      return [op.file, ...op.images];
    case 'imagesToPdf':
      return op.images.map((item) => item.buffer);
  }
}

function dispatchToWorker(
  op: PdfWorkerOp,
  onProgress?: (current: number, total: number) => void
): Promise<PdfProcessResult> {
  const worker = getWorker(op);
  if (!worker) {
    return processPdfOp(op, onProgress);
  }

  jobCounter += 1;
  const id = `pdf-job-${jobCounter}`;

  return new Promise<PdfProcessResult>((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
    };

    const handleMessage = (event: MessageEvent<PdfWorkerResponseMessage>) => {
      const msg = event.data;
      if (!msg || msg.id !== id) return;
      if (msg.type === 'progress') {
        onProgress?.(msg.current, msg.total);
        return;
      }
      cleanup();
      if (msg.ok) {
        if (msg.op === 'splitGroups') {
          resolve({ op: 'splitGroups', files: msg.files });
        } else if (msg.op === 'compress') {
          resolve({ op: 'compress', data: msg.data, result: msg.result });
        } else {
          resolve({ op: msg.op, data: msg.data });
        }
      } else {
        reject(new Error(msg.error));
      }
    };

    const handleError = () => {
      cleanup();
      worker.terminate();
      sharedWorker = null;
      reject(
        new Error(
          "This PDF is too large for your device's memory or the background worker stopped. Try a smaller file or close other tabs."
        )
      );
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    const req: PdfWorkerRequestMessage = { ...op, id };
    const transfer = collectRequestTransferables(op);
    worker.postMessage(req, transfer);
  });
}

/**
 * Runs a PDF worker operation sequentially (one job at a time), transferring ArrayBuffers
 * without copying so large PDFs do not exhaust browser memory.
 */
export function runPdfJob(
  op: PdfWorkerOp,
  onProgress?: (current: number, total: number) => void
): Promise<PdfProcessResult> {
  const task = queueTail.then(() => dispatchToWorker(op, onProgress));
  queueTail = task.then(
    () => undefined,
    () => undefined
  );
  return task;
}
