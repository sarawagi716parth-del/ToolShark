import {
  type ImageWorkerOp,
  processImageOp,
} from '../lib/image/imageProcessor';

export type WorkerRequestMessage = ImageWorkerOp & {
  id: string;
};

export type WorkerResponseMessage =
  | {
      id: string;
      type: 'progress';
      progress: number;
    }
  | {
      id: string;
      type: 'result';
      ok: true;
      blob: Blob;
      width: number;
      height: number;
      note?: string;
    }
  | {
      id: string;
      type: 'result';
      ok: false;
      error: string;
    };

self.onmessage = async (event: MessageEvent<WorkerRequestMessage>) => {
  const payload = event.data;
  try {
    const res = await processImageOp(payload, (progress) => {
      const msg: WorkerResponseMessage = {
        id: payload.id,
        type: 'progress',
        progress,
      };
      self.postMessage(msg);
    });
    const done: WorkerResponseMessage = {
      id: payload.id,
      type: 'result',
      ok: true,
      blob: res.blob,
      width: res.width,
      height: res.height,
      note: res.note,
    };
    self.postMessage(done);
  } catch (err) {
    const failed: WorkerResponseMessage = {
      id: payload.id,
      type: 'result',
      ok: false,
      error: err instanceof Error ? err.message : 'Image processing failed.',
    };
    self.postMessage(failed);
  }
};
