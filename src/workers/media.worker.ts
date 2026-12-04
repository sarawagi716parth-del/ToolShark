import { MediaConversionError } from '../lib/media/audioPlan';
import {
  type MediaProcessResult,
  type MediaWorkerOp,
  processMediaOp,
} from '../lib/media/mediaProcessor';

export type MediaWorkerRequestMessage =
  | { type: 'run'; id: string; op: MediaWorkerOp }
  | { type: 'cancel'; id: string };

export type MediaWorkerResponseMessage =
  | {
      type: 'progress';
      id: string;
      progress: number;
    }
  | {
      type: 'done';
      id: string;
      ok: true;
      result: MediaProcessResult;
    }
  | {
      type: 'done';
      id: string;
      ok: false;
      error: string;
      reasonCode?: string;
    };

const activeJobs = new Map<string, AbortController>();

self.addEventListener(
  'message',
  (event: MessageEvent<MediaWorkerRequestMessage>) => {
    const msg = event.data;
    if (!msg) return;

    if (msg.type === 'cancel') {
      const controller = activeJobs.get(msg.id);
      controller?.abort();
      return;
    }

    const { id, op } = msg;
    const controller = new AbortController();
    activeJobs.set(id, controller);

    void processMediaOp(
      op,
      (progress) => {
        const progressMsg: MediaWorkerResponseMessage = {
          type: 'progress',
          id,
          progress,
        };
        self.postMessage(progressMsg);
      },
      controller.signal
    ).then(
      (result) => {
        activeJobs.delete(id);
        const doneMsg: MediaWorkerResponseMessage = {
          type: 'done',
          id,
          ok: true,
          result,
        };
        (
          self as unknown as {
            postMessage: (msg: unknown, transfer?: Transferable[]) => void;
          }
        ).postMessage(doneMsg, [result.bytes.buffer]);
      },
      (err: unknown) => {
        activeJobs.delete(id);
        const userMessage =
          err instanceof MediaConversionError
            ? err.userMessage
            : err instanceof Error
              ? err.message
              : 'Media processing failed.';
        const reasonCode =
          err instanceof MediaConversionError ? err.reasonCode : undefined;
        const doneMsg: MediaWorkerResponseMessage = {
          type: 'done',
          id,
          ok: false,
          error: userMessage,
          reasonCode,
        };
        self.postMessage(doneMsg);
      }
    );
  }
);
