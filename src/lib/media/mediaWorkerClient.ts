import type {
  MediaWorkerRequestMessage,
  MediaWorkerResponseMessage,
} from '../../workers/media.worker';
import { MediaConversionError } from './audioPlan';
import {
  type MediaProcessResult,
  type MediaWorkerOp,
  processMediaOp,
} from './mediaProcessor';

let sharedWorker: Worker | null = null;
let jobCounter = 0;
let queueTail: Promise<void> = Promise.resolve();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null;
  }
  if (!sharedWorker) {
    try {
      sharedWorker = new Worker(
        new URL('../../workers/media.worker.ts', import.meta.url),
        { type: 'module' }
      );
    } catch {
      sharedWorker = null;
      return null;
    }
  }
  return sharedWorker;
}

export interface RunMediaJobOptions {
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

function dispatchToWorker(
  op: MediaWorkerOp,
  options?: RunMediaJobOptions
): Promise<MediaProcessResult> {
  if (options?.signal?.aborted) {
    return Promise.reject(
      new MediaConversionError('Conversion canceled.', 'canceled')
    );
  }

  const worker = getWorker();
  if (!worker) {
    return processMediaOp(op, options?.onProgress, options?.signal);
  }

  jobCounter += 1;
  const id = `media-job-${jobCounter}`;

  return new Promise<MediaProcessResult>((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener('message', handleMessage);
      worker.removeEventListener('error', handleError);
      options?.signal?.removeEventListener('abort', handleAbort);
    };

    const handleAbort = () => {
      const cancelMsg: MediaWorkerRequestMessage = { type: 'cancel', id };
      worker.postMessage(cancelMsg);
    };

    const handleMessage = (event: MessageEvent<MediaWorkerResponseMessage>) => {
      const msg = event.data;
      if (!msg || msg.id !== id) return;
      if (msg.type === 'progress') {
        options?.onProgress?.(msg.progress);
        return;
      }
      cleanup();
      if (msg.ok) {
        resolve(msg.result);
      } else {
        reject(new MediaConversionError(msg.error, msg.reasonCode));
      }
    };

    const handleError = () => {
      cleanup();
      worker.terminate();
      sharedWorker = null;
      processMediaOp(op, options?.onProgress, options?.signal).then(
        resolve,
        (err) => {
          if (err instanceof MediaConversionError) {
            reject(err);
          } else {
            reject(
              new MediaConversionError(
                'Media processing stopped unexpectedly in the background worker. Try a smaller file or close other tabs.',
                'worker_crashed'
              )
            );
          }
        }
      );
    };

    worker.addEventListener('message', handleMessage);
    worker.addEventListener('error', handleError);
    options?.signal?.addEventListener('abort', handleAbort, { once: true });

    const req: MediaWorkerRequestMessage = { type: 'run', id, op };
    worker.postMessage(req);
  });
}

/**
 * Runs a media worker job sequentially (one job at a time) to avoid exhausting device memory.
 */
export function runMediaJob(
  op: MediaWorkerOp,
  options?: RunMediaJobOptions
): Promise<MediaProcessResult> {
  const task = queueTail.then(() => dispatchToWorker(op, options));
  queueTail = task.then(
    () => undefined,
    () => undefined
  );
  return task;
}
