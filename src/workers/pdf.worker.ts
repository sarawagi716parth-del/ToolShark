import {
  type PdfProcessResult,
  type PdfWorkerOp,
  processPdfOp,
} from '../lib/pdf/pdfProcessor';

export type PdfWorkerRequestMessage = PdfWorkerOp & {
  id: string;
};

export type PdfWorkerResponseMessage =
  | ({
      id: string;
      ok: true;
    } & PdfProcessResult)
  | {
      id: string;
      ok: false;
      error: string;
    };

function collectResultTransferables(res: PdfProcessResult): Transferable[] {
  if (res.op === 'splitGroups') {
    return res.files;
  }
  return [res.data];
}

self.onmessage = async (event: MessageEvent<PdfWorkerRequestMessage>) => {
  const payload = event.data;
  try {
    const result = await processPdfOp(payload);
    const done: PdfWorkerResponseMessage = {
      id: payload.id,
      ok: true,
      ...result,
    };
    const transferables = collectResultTransferables(result);
    (self as unknown as { postMessage: (msg: unknown, transfer?: Transferable[]) => void }).postMessage(
      done,
      transferables
    );
  } catch (err) {
    const failed: PdfWorkerResponseMessage = {
      id: payload.id,
      ok: false,
      error: err instanceof Error ? err.message : 'PDF processing failed.',
    };
    self.postMessage(failed);
  }
};
