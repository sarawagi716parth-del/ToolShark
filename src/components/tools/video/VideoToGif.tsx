import { useEffect, useId, useRef, useState } from 'react';
import { toEvenDimension } from '../../../lib/media/compressPlan';
import { formatMediaTime, parseMediaTime } from '../../../lib/media/time';
import { formatBytes } from '../../../lib/shared/files';
import ConversionProgress from '../../ui/ConversionProgress';
import FileDropzone from '../../ui/FileDropzone';
import MediaErrorAlert from '../../ui/MediaErrorAlert';
import MediaInfoCard from '../../ui/MediaInfoCard';
import MediaResultPanel from '../../ui/MediaResultPanel';
import MediaSupportNotice from '../../ui/MediaSupportNotice';
import NumberField from '../../ui/NumberField';
import SegmentedToggle from '../../ui/SegmentedToggle';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  LARGE_MEDIA_WARNING_TEXT,
  WARN_MEDIA_MB,
  useMediaTask,
} from './useMediaTask';

type GifFps = '5' | '10' | '15';
type GifWidth = '240' | '320' | '480';

function VideoToGif() {
  const task = useMediaTask();
  const [startStr, setStartStr] = useState('0:00.0');
  const [lengthStr, setLengthStr] = useState('5');
  const [lengthParsed, setLengthParsed] = useState<number | null>(5);
  const [fps, setFps] = useState<GifFps>('10');
  const [width, setWidth] = useState<GifWidth>('320');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const startId = useId();

  useEffect(() => {
    if (!task.file || !task.probe?.video) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(task.file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [task.file, task.probe?.video]);

  const noVideoTrack = Boolean(task.probe && !task.probe.video);
  const duration = task.probe?.durationSec ?? 0;
  const parsedStart = parseMediaTime(startStr);

  const startInvalid =
    task.probe !== null &&
    (parsedStart === null || parsedStart < 0 || parsedStart >= duration);
  const lengthInvalid =
    lengthParsed === null || lengthParsed < 0.2 || lengthParsed > 15;

  const clampedLength =
    task.probe && parsedStart !== null && lengthParsed !== null
      ? Math.max(
          0.1,
          Math.min(15, lengthParsed, Math.max(0.1, duration - parsedStart))
        )
      : (lengthParsed ?? 5);

  let estimatedBytes = 0;
  if (task.probe?.video) {
    const outW = Math.min(Number(width), task.probe.video.displayWidth);
    const outH = toEvenDimension(
      (task.probe.video.displayHeight * outW) / task.probe.video.displayWidth
    );
    const frameCount = Math.max(1, Math.round(clampedLength * Number(fps)));
    estimatedBytes = frameCount * outW * outH * 0.5;
  }

  const canConvert =
    Boolean(task.file && task.probe?.video) &&
    !task.probing &&
    !task.running &&
    !noVideoTrack &&
    !startInvalid &&
    !lengthInvalid;

  const handleSetStartHere = () => {
    const t = videoRef.current?.currentTime ?? 0;
    const clamped = Math.max(0, Math.min(t, Math.max(0, duration - 0.5)));
    setStartStr(formatMediaTime(clamped));
  };

  const handleCreateGif = () => {
    if (
      !task.file ||
      !task.probe?.video ||
      parsedStart === null ||
      lengthParsed === null ||
      startInvalid ||
      lengthInvalid
    ) {
      return;
    }

    void task.startJob({
      op: 'toGif',
      file: task.file,
      fileName: task.file.name,
      startSec: parsedStart,
      lengthSec: lengthParsed,
      fps: Number(fps) as 5 | 10 | 15,
      width: Number(width) as 240 | 320 | 480,
    });
  };

  return (
    <div className="space-y-6">
      <MediaSupportNotice capabilities={task.capabilities} />

      <FileDropzone
        accept=".mp4,.mov,.mkv,.webm,.avi,.m4v,video/*"
        multiple={false}
        maxFiles={1}
        maxFileSizeMB={WARN_MEDIA_MB}
        largeFileWarningText={LARGE_MEDIA_WARNING_TEXT}
        helpText="Turns up to 15 seconds of video into a looping animated GIF — max 2 GB per file."
        onFiles={(files) => {
          void task.selectFile(files, (info) => {
            setStartStr('0:00.0');
            const defaultLen = Math.min(5, Math.max(1, Math.floor(info.durationSec)));
            setLengthStr(String(defaultLen));
            setLengthParsed(defaultLen);
          });
        }}
      />

      {task.probing && (
        <p className="text-sm text-slate-600" role="status">
          Reading video info...
        </p>
      )}

      {task.file && task.probe && (
        <MediaInfoCard
          fileName={task.file.name}
          probe={task.probe}
          onRemove={task.running ? undefined : task.clearFile}
        />
      )}

      {noVideoTrack && (
        <MediaErrorAlert message="This file does not contain a video track to convert to GIF." />
      )}

      {task.file && task.probe?.video && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-5 shadow-xs">
          {previewUrl && (
            <video
              ref={videoRef}
              src={previewUrl}
              controls
              playsInline
              preload="metadata"
              aria-label="Video preview for choosing GIF start time"
              className="w-full max-h-72 rounded-lg bg-slate-950"
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor={startId}
                className="block text-sm font-medium text-slate-700"
              >
                Start time (mm:ss.s or seconds)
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
                {previewUrl && (
                  <button
                    type="button"
                    onClick={handleSetStartHere}
                    className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    Set start here
                  </button>
                )}
              </div>
              {startInvalid && (
                <p className="text-xs text-red-700" role="alert">
                  Enter a valid start time earlier than {formatMediaTime(duration)}.
                </p>
              )}
            </div>

            <NumberField
              label="Length"
              value={lengthStr}
              suffix="seconds"
              placeholder="5"
              helpText="Up to 15 seconds per GIF (loops forever automatically)."
              error={
                lengthInvalid ? 'Enter a length between 0.2 and 15 seconds' : null
              }
              onChange={(raw, parsed) => {
                setLengthStr(raw);
                setLengthParsed(parsed);
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SegmentedToggle<GifFps>
              label="Frame rate"
              value={fps}
              onChange={setFps}
              options={[
                { value: '5', label: '5 fps' },
                { value: '10', label: '10 fps' },
                { value: '15', label: '15 fps' },
              ]}
            />

            <SegmentedToggle<GifWidth>
              label="Width"
              value={width}
              onChange={setWidth}
              options={[
                { value: '240', label: '240 px' },
                { value: '320', label: '320 px' },
                { value: '480', label: '480 px' },
              ]}
            />
          </div>

          {estimatedBytes > 0 && (
            <p className="text-xs text-slate-600">
              Rough estimated GIF size: <strong>~{formatBytes(estimatedBytes)}</strong>
            </p>
          )}

          {estimatedBytes > 20_000_000 && (
            <div
              role="status"
              className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
            >
              Estimated GIF is over 20 MB. Consider a shorter length, lower frame rate, or smaller width.
            </div>
          )}

          <div className="pt-1">
            <button
              type="button"
              disabled={!canConvert}
              onClick={handleCreateGif}
              className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {task.running ? 'Creating GIF...' : 'Create GIF'}
            </button>
          </div>
        </div>
      )}

      <ConversionProgress
        active={task.running}
        progress={task.progress}
        label="Encoding animated GIF..."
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

export default withToolErrorBoundary(VideoToGif);
