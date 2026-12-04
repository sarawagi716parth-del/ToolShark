import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MediaConversionError,
  type MediaCapabilities,
} from '../../../lib/media/audioPlan';
import { getMediaCapabilities } from '../../../lib/media/capabilities';
import type {
  MediaProcessResult,
  MediaWorkerOp,
} from '../../../lib/media/mediaProcessor';
import { runMediaJob } from '../../../lib/media/mediaWorkerClient';
import { probeMedia, type MediaProbeInfo } from '../../../lib/media/probe';
import { triggerBlobDownload } from '../../../lib/shared/files';

export const MAX_MEDIA_BYTES = 2 * 1024 * 1024 * 1024;
export const WARN_MEDIA_MB = 500;
export const LARGE_MEDIA_WARNING_TEXT =
  'Very large file; this may be slow or run out of memory on phones.';

export interface UseMediaTaskResult {
  capabilities: MediaCapabilities | null;
  file: File | null;
  probe: MediaProbeInfo | null;
  probing: boolean;
  running: boolean;
  canceling: boolean;
  progress: number;
  result: MediaProcessResult | null;
  error: string | null;
  reasonCode: string | null;
  canceledNotice: string | null;
  selectFile: (
    incoming: File[],
    onProbed?: (probe: MediaProbeInfo, file: File) => void
  ) => Promise<void>;
  clearFile: () => void;
  setValidationError: (msg: string | null) => void;
  startJob: (op: MediaWorkerOp) => Promise<MediaProcessResult | null>;
  cancelJob: () => void;
  downloadResult: () => void;
}

export function useMediaTask(): UseMediaTaskResult {
  const [capabilities, setCapabilities] = useState<MediaCapabilities | null>(
    null
  );
  const [file, setFile] = useState<File | null>(null);
  const [probe, setProbe] = useState<MediaProbeInfo | null>(null);
  const [probing, setProbing] = useState(false);
  const [running, setRunning] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<MediaProcessResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reasonCode, setReasonCode] = useState<string | null>(null);
  const [canceledNotice, setCanceledNotice] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const selectionTokenRef = useRef(0);

  useEffect(() => {
    const webCodecs =
      typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined';
    setCapabilities({
      webCodecs,
      avc: webCodecs,
      vp9: webCodecs,
      aac: false,
      opus: webCodecs,
      mp3: webCodecs,
    });

    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const clearFile = useCallback(() => {
    selectionTokenRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setFile(null);
    setProbe(null);
    setProbing(false);
    setRunning(false);
    setCanceling(false);
    setProgress(0);
    setResult(null);
    setError(null);
    setReasonCode(null);
    setCanceledNotice(null);
  }, []);

  const selectFile = useCallback(
    async (
      incoming: File[],
      onProbed?: (info: MediaProbeInfo, picked: File) => void
    ) => {
      const picked = incoming[0];
      if (!picked) return;

      selectionTokenRef.current += 1;
      const token = selectionTokenRef.current;

      abortRef.current?.abort();
      abortRef.current = null;
      setResult(null);
      setError(null);
      setReasonCode(null);
      setCanceledNotice(null);
      setProgress(0);

      if (picked.size > MAX_MEDIA_BYTES) {
        setFile(null);
        setProbe(null);
        setProbing(false);
        setError(
          'This file is over 2 GB. Please choose a file up to 2 GB so it can run safely in browser memory.'
        );
        return;
      }

      setFile(picked);
      setProbe(null);
      setProbing(true);

      try {
        const [info, caps] = await Promise.all([
          probeMedia(picked),
          getMediaCapabilities(),
        ]);
        if (selectionTokenRef.current !== token) return;
        setCapabilities(caps);
        setProbe(info);
        setProbing(false);
        onProbed?.(info, picked);
      } catch (err: unknown) {
        if (selectionTokenRef.current !== token) return;
        setProbing(false);
        setProbe(null);
        if (err instanceof MediaConversionError) {
          setError(err.userMessage);
          setReasonCode(err.reasonCode ?? null);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : "Could not read this file's media streams."
          );
        }
      }
    },
    []
  );

  const startJob = useCallback(
    async (op: MediaWorkerOp): Promise<MediaProcessResult | null> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setRunning(true);
      setCanceling(false);
      setProgress(0);
      setResult(null);
      setError(null);
      setReasonCode(null);
      setCanceledNotice(null);

      try {
        const res = await runMediaJob(op, {
          onProgress: (p) => setProgress(p),
          signal: controller.signal,
        });
        setResult(res);
        setProgress(1);
        return res;
      } catch (err: unknown) {
        if (
          err instanceof MediaConversionError &&
          err.reasonCode === 'canceled'
        ) {
          setCanceledNotice('Conversion canceled.');
          return null;
        }
        if (err instanceof MediaConversionError) {
          setError(err.userMessage);
          setReasonCode(err.reasonCode ?? null);
        } else {
          setError(
            err instanceof Error
              ? err.message
              : 'Media processing failed on this file.'
          );
        }
        return null;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setRunning(false);
        setCanceling(false);
      }
    },
    []
  );

  const cancelJob = useCallback(() => {
    if (!abortRef.current) return;
    setCanceling(true);
    abortRef.current.abort();
  }, []);

  const downloadResult = useCallback(() => {
    if (!result) return;
    const blobPart =
      result.bytes.buffer instanceof ArrayBuffer
        ? (result.bytes as Uint8Array<ArrayBuffer>)
        : new Uint8Array(result.bytes);
    const blob = new Blob([blobPart], { type: result.mimeType });
    triggerBlobDownload(blob, result.outputName);
  }, [result]);

  return {
    capabilities,
    file,
    probe,
    probing,
    running,
    canceling,
    progress,
    result,
    error,
    reasonCode,
    canceledNotice,
    selectFile,
    clearFile,
    setValidationError: (msg) => {
      setError(msg);
      setReasonCode(null);
    },
    startJob,
    cancelJob,
    downloadResult,
  };
}
