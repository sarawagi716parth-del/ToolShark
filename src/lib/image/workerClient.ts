import type {
  WorkerRequestMessage,
  WorkerResponseMessage,
} from '../../workers/image.worker';
import {
  type ImageProcessResult,
  type ImageWorkerOp,
  processImageOp,
} from './imageProcessor';

let sharedWorker: Worker | null = null;
let jobCounter = 0;
let queueTail: Promise<void> = Promise.resolve();

function supportsWorkerCanvas(): boolean {
  return (
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap === 'function'
  );
}

function getWorker(): Worker | null {
  if (!supportsWorkerCanvas()) {
    return null;
  }
  if (!sharedWorker) {
    try {
      sharedWorker = new Worker(
        new URL('../../workers/image.worker.ts', import.meta.url),
        { type: 'module' }
      );
    } catch {
      sharedWorker = null;
      return null;
    }
  }
  return sharedWorker;
}

function dispatchToWorker(
  op: ImageWorkerOp,
  onProgress?: (progress: number) => void
): Promise<ImageProcessResult> {
  const worker = getWorker();
  if (!worker) {
    return processImageOp(op, onProgress);
  }

  jobCounter += 1;
  const id = `img-job-${jobCounter}`;

  return new Promise<ImageProcessResult>((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
    };

    const handleMessage = (event: MessageEvent<WorkerResponseMessage>) => {
      const msg = event.data;
      if (!msg || msg.id !== id) return;
      if (msg.type === 'progress') {
        onProgress?.(msg.progress);
        return;
      }
      cleanup();
      if (msg.ok) {
        resolve({
          blob: msg.blob,
          width: msg.width,
          height: msg.height,
          note: msg.note,
        });
      } else if (
        typeof Image !== 'undefined' &&
        /createImageBitmap|Blob/i.test(msg.error)
      ) {
        // Fallback to main thread decoding (e.g. WebKit Worker Blob/createImageBitmap bug).
        processImageOp(op, onProgress).then(resolve, () => {
          reject(new Error(msg.error));
        });
      } else {
        reject(new Error(msg.error));
      }
    };

    const handleError = () => {
      cleanup();
      worker.terminate();
      sharedWorker = null;
      // Fallback to main thread if worker execution fails.
      processImageOp(op, onProgress).then(resolve, () => {
        reject(
          new Error(
            "This image is too large for your device's memory. Try a smaller image or close other tabs."
          )
        );
      });
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);

    const req: WorkerRequestMessage = { ...op, id };
    worker.postMessage(req);
  });
}

/**
 * Runs an image worker operation sequentially (one file at a time)
 * so large batches do not exhaust mobile browser memory.
 */
export function runImageJob(
  op: ImageWorkerOp,
  onProgress?: (progress: number) => void
): Promise<ImageProcessResult> {
  const task = queueTail.then(() => dispatchToWorker(op, onProgress));
  queueTail = task.then(
    () => undefined,
    () => undefined
  );
  return task;
}
