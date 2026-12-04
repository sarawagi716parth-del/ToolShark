import { useState } from 'react';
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

type TargetFormat = 'mp4' | 'webm';
type ConvertMode = 'fast' | 'compatible';

function VideoConverter() {
  const task = useMediaTask();
  const [targetFormat, setTargetFormat] = useState<TargetFormat>('mp4');
  const [mode, setMode] = useState<ConvertMode>('fast');

  const webCodecsUnsupported =
    task.capabilities !== null && !task.capabilities.webCodecs;
  const noVideoTrack = Boolean(task.probe && !task.probe.video);

  const canConvert =
    Boolean(task.file && task.probe?.video) &&
    !task.probing &&
    !task.running &&
    !webCodecsUnsupported;

  const handleConvert = () => {
    if (!task.file || !task.probe?.video) return;
    void task.startJob({
      op: 'convertVideo',
      file: task.file,
      fileName: task.file.name,
      targetFormat,
      mode,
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
        helpText="MOV, MKV, WebM, MP4, AVI, or M4V — max 2 GB per file."
        onFiles={(files) => {
          void task.selectFile(files);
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
        <MediaErrorAlert message="This file does not contain a video track to convert." />
      )}

      {task.file && task.probe?.video && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-5 shadow-xs">
          <SegmentedToggle<TargetFormat>
            label="Output format"
            value={targetFormat}
            onChange={setTargetFormat}
            options={[
              { value: 'mp4', label: 'MP4' },
              { value: 'webm', label: 'WebM' },
            ]}
          />

          <div className="space-y-2">
            <SegmentedToggle<ConvertMode>
              label="Conversion mode"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'fast', label: 'Fast (keep quality)' },
                { value: 'compatible', label: 'Most compatible' },
              ]}
            />
            <p className="text-xs text-slate-600">
              {mode === 'fast'
                ? 'Fast copies existing streams without re-encoding whenever compatible with the output format.'
                : targetFormat === 'mp4'
                  ? 'Most compatible ensures H.264 video with broadly playable audio (AAC or MP3).'
                  : 'Most compatible re-encodes video to VP9 and audio to Opus for WebM.'}
            </p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              disabled={!canConvert}
              onClick={handleConvert}
              className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {task.running
                ? 'Converting...'
                : `Convert to ${targetFormat.toUpperCase()}`}
            </button>
          </div>
        </div>
      )}

      <ConversionProgress
        active={task.running}
        progress={task.progress}
        label={`Converting video to ${targetFormat.toUpperCase()}...`}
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

export default withToolErrorBoundary(VideoConverter);
