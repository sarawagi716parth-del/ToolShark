import { useState } from 'react';
import type {
  CompressionMode,
  CompressionQualityPreset,
} from '../../../lib/media/compressPlan';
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

const TARGET_PRESETS = [
  { label: 'Discord (10 MB)', value: 10 },
  { label: 'WhatsApp (16 MB)', value: 16 },
  { label: 'Email (25 MB)', value: 25 },
] as const;

function VideoCompressor() {
  const task = useMediaTask();
  const [mode, setMode] = useState<CompressionMode>('target');
  const [targetMbStr, setTargetMbStr] = useState('10');
  const [targetMb, setTargetMb] = useState<number | null>(10);
  const [quality, setQuality] = useState<CompressionQualityPreset>('medium');

  const webCodecsUnsupported =
    task.capabilities !== null && !task.capabilities.webCodecs;
  const noVideoTrack = Boolean(task.probe && !task.probe.video);

  const targetOutOfRange =
    mode === 'target' &&
    (targetMb === null || targetMb < 0.1 || targetMb > 2000);

  const canCompress =
    Boolean(task.file && task.probe?.video) &&
    !task.probing &&
    !task.running &&
    !webCodecsUnsupported &&
    !noVideoTrack &&
    !targetOutOfRange;

  const handleCompress = () => {
    if (!task.file || !task.probe?.video) return;
    if (mode === 'target' && (targetMb === null || targetMb < 0.1 || targetMb > 2000)) {
      task.setValidationError('Enter a target size between 0.1 MB and 2,000 MB.');
      return;
    }

    void task.startJob({
      op: 'compress',
      file: task.file,
      fileName: task.file.name,
      mode,
      targetMB: mode === 'target' ? (targetMb ?? 10) : undefined,
      quality: mode === 'quality' ? quality : undefined,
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
        helpText="MP4, MOV, MKV, WebM, AVI, or M4V — max 2 GB per file."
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
        <MediaErrorAlert message="This file does not contain a video track to compress." />
      )}

      {task.file && task.probe?.video && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-5 shadow-xs">
          <SegmentedToggle<CompressionMode>
            label="Compression mode"
            value={mode}
            onChange={(val) => {
              setMode(val);
              task.setValidationError(null);
            }}
            options={[
              { value: 'target', label: 'Target file size' },
              { value: 'quality', label: 'Quality preset' },
            ]}
          />

          {mode === 'target' ? (
            <div className="space-y-4">
              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Quick targets
                </span>
                <div className="flex flex-wrap gap-2">
                  {TARGET_PRESETS.map((preset) => {
                    const active = targetMb === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => {
                          setTargetMbStr(String(preset.value));
                          setTargetMb(preset.value);
                          task.setValidationError(null);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                          active
                            ? 'border-sky-700 bg-sky-700 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="max-w-xs">
                <NumberField
                  label="Custom target size"
                  value={targetMbStr}
                  suffix="MB"
                  placeholder="10"
                  helpText="1 MB = 1,000,000 bytes (enter 1–2,000 MB, or decimal sizes like 0.5)."
                  error={
                    targetOutOfRange
                      ? 'Enter a number between 0.1 and 2,000 MB'
                      : null
                  }
                  onChange={(raw, parsed) => {
                    setTargetMbStr(raw);
                    setTargetMb(parsed);
                  }}
                />
              </div>
            </div>
          ) : (
            <SegmentedToggle<CompressionQualityPreset>
              label="Output quality"
              value={quality}
              onChange={setQuality}
              options={[
                { value: 'high', label: 'High (70%)' },
                { value: 'medium', label: 'Medium (45%)' },
                { value: 'low', label: 'Low (25%)' },
              ]}
            />
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={!canCompress}
              onClick={handleCompress}
              className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {task.running ? 'Compressing...' : 'Compress video'}
            </button>
          </div>
        </div>
      )}

      <ConversionProgress
        active={task.running}
        progress={task.progress}
        label="Compressing video to MP4..."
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

export default withToolErrorBoundary(VideoCompressor);
