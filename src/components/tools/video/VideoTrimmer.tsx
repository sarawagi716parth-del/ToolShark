import { useEffect, useId, useRef, useState } from 'react';
import { formatDurationCompact } from '../../../lib/media/naming';
import { formatMediaTime, parseMediaTime } from '../../../lib/media/time';
import ConversionProgress from '../../ui/ConversionProgress';
import FileDropzone from '../../ui/FileDropzone';
import MediaErrorAlert from '../../ui/MediaErrorAlert';
import MediaInfoCard from '../../ui/MediaInfoCard';
import MediaResultPanel from '../../ui/MediaResultPanel';
import MediaSupportNotice from '../../ui/MediaSupportNotice';
import SegmentedToggle from '../../ui/SegmentedToggle';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  LARGE_MEDIA_WARNING_TEXT,
  WARN_MEDIA_MB,
  useMediaTask,
} from './useMediaTask';

type TrimMode = 'fast' | 'exact';

function VideoTrimmer() {
  const task = useMediaTask();
  const [mode, setMode] = useState<TrimMode>('fast');
  const [startStr, setStartStr] = useState('0:00.0');
  const [endStr, setEndStr] = useState('0:00.0');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const startId = useId();
  const endId = useId();

  useEffect(() => {
    if (!task.file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(task.file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [task.file]);

  const webCodecsUnsupported =
    task.capabilities !== null && !task.capabilities.webCodecs;
  const duration = task.probe?.durationSec ?? 0;
  const parsedStart = parseMediaTime(startStr);
  const parsedEnd = parseMediaTime(endStr);

  let rangeError: string | null = null;
  if (task.probe) {
    if (parsedStart === null || parsedEnd === null) {
      rangeError = 'Enter times in mm:ss.s format (for example 0:05.0).';
    } else if (parsedStart < 0 || parsedEnd > duration + 0.1) {
      rangeError = `Times must stay within the file length (${formatMediaTime(duration)}).`;
    } else if (parsedEnd <= parsedStart) {
      rangeError = 'End time must be after start time.';
    } else if (parsedEnd - parsedStart < 0.1) {
      rangeError = 'Selected clip must be at least 0.1 seconds long.';
    }
  }

  const clipLengthSec =
    parsedStart !== null && parsedEnd !== null && parsedEnd > parsedStart
      ? parsedEnd - parsedStart
      : null;

  const canTrim =
    Boolean(task.file && task.probe) &&
    (Boolean(task.probe?.video) || Boolean(task.probe?.audio)) &&
    !task.probing &&
    !task.running &&
    !rangeError &&
    !(mode === 'exact' && webCodecsUnsupported);

  const handleSetStartHere = () => {
    const t = mediaRef.current?.currentTime ?? 0;
    const clamped = Math.max(0, Math.min(t, Math.max(0, duration - 0.1)));
    setStartStr(formatMediaTime(clamped));
  };

  const handleSetEndHere = () => {
    const t = mediaRef.current?.currentTime ?? duration;
    const clamped = Math.max(0.1, Math.min(t, duration));
    setEndStr(formatMediaTime(clamped));
  };

  const handleTrim = () => {
    if (!task.file || !task.probe || parsedStart === null || parsedEnd === null || rangeError) {
      return;
    }
    const clampedEnd = Math.min(parsedEnd, task.probe.durationSec);
    void task.startJob({
      op: 'trim',
      file: task.file,
      fileName: task.file.name,
      startSec: Math.max(0, parsedStart),
      endSec: Math.max(parsedStart + 0.1, clampedEnd),
      mode,
    });
  };

  return (
    <div className="space-y-6">
      <MediaSupportNotice capabilities={task.capabilities} />

      <FileDropzone
        accept="video/*,audio/*,.mp4,.mov,.mkv,.webm,.avi,.m4v,.mp3,.wav,.flac,.m4a,.ogg"
        multiple={false}
        maxFiles={1}
        maxFileSizeMB={WARN_MEDIA_MB}
        largeFileWarningText={LARGE_MEDIA_WARNING_TEXT}
        helpText="MP4, MOV, MKV, WebM, MP3, WAV, M4A, or OGG — max 2 GB per file."
        onFiles={(files) => {
          void task.selectFile(files, (info) => {
            setStartStr('0:00.0');
            setEndStr(formatMediaTime(info.durationSec));
          });
        }}
      />

      {task.probing && (
        <p className="text-sm text-slate-600" role="status">
          Reading media info...
        </p>
      )}

      {task.file && task.probe && (
        <MediaInfoCard
          fileName={task.file.name}
          probe={task.probe}
          onRemove={task.running ? undefined : task.clearFile}
        />
      )}

      {task.file && task.probe && previewUrl && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-5 shadow-xs">
          {task.probe.video ? (
            <video
              ref={(el) => {
                mediaRef.current = el;
              }}
              src={previewUrl}
              controls
              playsInline
              preload="metadata"
              aria-label="Video preview for setting trim timestamps"
              className="w-full max-h-80 rounded-lg bg-slate-950"
            />
          ) : (
            <audio
              ref={(el) => {
                mediaRef.current = el;
              }}
              src={previewUrl}
              controls
              preload="metadata"
              aria-label="Audio preview for setting trim timestamps"
              className="w-full"
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label
                htmlFor={startId}
                className="block text-sm font-medium text-slate-700"
              >
                Start time (mm:ss.s)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={startId}
                  type="text"
                  value={startStr}
                  onChange={(e) => setStartStr(e.target.value)}
                  placeholder="0:00.0"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 shadow-xs focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
                />
                <button
                  type="button"
                  onClick={handleSetStartHere}
                  className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Set start here
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor={endId}
                className="block text-sm font-medium text-slate-700"
              >
                End time (mm:ss.s)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={endId}
                  type="text"
                  value={endStr}
                  onChange={(e) => setEndStr(e.target.value)}
                  placeholder="0:03.0"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 shadow-xs focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
                />
                <button
                  type="button"
                  onClick={handleSetEndHere}
                  className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Set end here
                </button>
              </div>
            </div>
          </div>

          {clipLengthSec !== null && !rangeError && (
            <p className="text-xs font-medium text-slate-700">
              Selected length: {formatDurationCompact(clipLengthSec)}
            </p>
          )}

          {rangeError && (
            <p className="text-xs font-medium text-red-700" role="alert">
              {rangeError}
            </p>
          )}

          <div className="space-y-2">
            <SegmentedToggle<TrimMode>
              label="Trim mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'fast', label: 'Fast (no quality loss)' },
                { value: 'exact', label: 'Exact (frame-accurate)' },
              ]}
            />
            <p className="text-xs text-slate-600">
              {mode === 'fast'
                ? 'Fast keeps full original quality without re-encoding, though it cuts at the nearest keyframe (within a second or two).'
                : 'Exact re-encodes the trimmed section so the cut matches your exact start and end timestamps.'}
            </p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              disabled={!canTrim}
              onClick={handleTrim}
              className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {task.running ? 'Trimming...' : 'Trim clip'}
            </button>
          </div>
        </div>
      )}

      <ConversionProgress
        active={task.running}
        progress={task.progress}
        label="Trimming media clip..."
        onCancel={task.cancelJob}
        canceling={task.canceling}
      />

      {task.canceledNotice && (
        <div
          role="status"
          className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
        >
          {task.canceledNotice}
        </div>
      )}

      {task.error && (
        <MediaErrorAlert message={task.error} reasonCode={task.reasonCode} />
      )}

      {task.result && (
        <MediaResultPanel
          result={task.result}
          originalSizeBytes={task.file?.size}
          onDownload={task.downloadResult}
        />
      )}
    </div>
  );
}

export default withToolErrorBoundary(VideoTrimmer);
