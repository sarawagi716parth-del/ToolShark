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

type ExtractFormat = 'mp3' | 'm4a';
type Mp3Bitrate = '128' | '192' | '320';

function VideoToMp3() {
  const task = useMediaTask();
  const [format, setFormat] = useState<ExtractFormat>('mp3');
  const [bitrate, setBitrate] = useState<Mp3Bitrate>('192');

  const webCodecsUnsupported =
    task.capabilities !== null && !task.capabilities.webCodecs;
  const hasAudio = Boolean(task.probe?.audio);
  const noSound = Boolean(task.probe && !task.probe.audio);
  const aacCopyAvailable = task.probe?.audio?.codec === 'aac';
  const activeFormat: ExtractFormat =
    format === 'm4a' && aacCopyAvailable ? 'm4a' : 'mp3';

  const canExtract =
    Boolean(task.file && hasAudio) &&
    !task.probing &&
    !task.running &&
    !webCodecsUnsupported;

  const handleExtract = () => {
    if (!task.file || !hasAudio) return;
    void task.startJob({
      op: 'extractAudio',
      file: task.file,
      fileName: task.file.name,
      format: activeFormat,
      bitrateKbps: Number(bitrate) as 128 | 192 | 320,
    });
  };

  return (
    <div className="space-y-6">
      <MediaSupportNotice capabilities={task.capabilities} />

      <FileDropzone
        accept="video/*,audio/*,.mp4,.mov,.mkv,.webm,.avi,.m4v,.m4a"
        multiple={false}
        maxFiles={1}
        maxFileSizeMB={WARN_MEDIA_MB}
        largeFileWarningText={LARGE_MEDIA_WARNING_TEXT}
        helpText="Extracts the audio track locally — max 2 GB per file."
        onFiles={(files) => {
          void task.selectFile(files, (info) => {
            if (info.audio?.codec !== 'aac') {
              setFormat('mp3');
            }
          });
        }}
      />

      {task.probing && (
        <p className="text-sm text-slate-600" role="status">
          Reading media tracks...
        </p>
      )}

      {task.file && task.probe && (
        <MediaInfoCard
          fileName={task.file.name}
          probe={task.probe}
          onRemove={task.running ? undefined : task.clearFile}
        />
      )}

      {noSound && (
        <MediaErrorAlert message="This video has no sound to extract." />
      )}

      {task.file && hasAudio && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-5 shadow-xs">
          {aacCopyAvailable ? (
            <SegmentedToggle<ExtractFormat>
              label="Output format"
              value={activeFormat}
              onChange={setFormat}
              options={[
                { value: 'mp3', label: 'MP3 (works everywhere)' },
                { value: 'm4a', label: 'M4A (no quality loss, fastest)' },
              ]}
            />
          ) : (
            <p className="text-sm text-slate-700">
              Output format: <strong className="text-slate-900">MP3</strong>
            </p>
          )}

          {activeFormat === 'mp3' && (
            <SegmentedToggle<Mp3Bitrate>
              label="MP3 audio quality"
              value={bitrate}
              onChange={setBitrate}
              options={[
                { value: '128', label: '128 kbps' },
                { value: '192', label: '192 kbps' },
                { value: '320', label: '320 kbps' },
              ]}
            />
          )}

          <div className="pt-1">
            <button
              type="button"
              disabled={!canExtract}
              onClick={handleExtract}
              className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {task.running
                ? 'Extracting audio...'
                : `Extract ${activeFormat.toUpperCase()}`}
            </button>
          </div>
        </div>
      )}

      <ConversionProgress
        active={task.running}
        progress={task.progress}
        label={`Extracting ${activeFormat.toUpperCase()} audio...`}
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

export default withToolErrorBoundary(VideoToMp3);
