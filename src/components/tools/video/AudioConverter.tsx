import { useId, useState } from 'react';
import {
  type AudioOutputFormatId,
  selectAudioConverterFormats,
} from '../../../lib/media/audioPlan';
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

type Mp3Bitrate = '128' | '192' | '320';
type OggBitrate = '96' | '128' | '192';
type M4aBitrate = '128' | '192';

function AudioConverter() {
  const task = useMediaTask();
  const [format, setFormat] = useState<AudioOutputFormatId>('mp3');
  const [mp3Bitrate, setMp3Bitrate] = useState<Mp3Bitrate>('192');
  const [oggBitrate, setOggBitrate] = useState<OggBitrate>('128');
  const [m4aBitrate, setM4aBitrate] = useState<M4aBitrate>('128');
  const formatLabelId = useId();

  const effectiveCaps = task.capabilities ?? {
    webCodecs: true,
    aac: false,
    opus: true,
    mp3: true,
  };
  const formatOptions = selectAudioConverterFormats(effectiveCaps);
  const m4aOption = formatOptions.find((f) => f.id === 'm4a');
  const activeOption = formatOptions.find((f) => f.id === format);
  const selectedFormat: AudioOutputFormatId = activeOption?.enabled
    ? format
    : 'mp3';

  const webCodecsUnsupported =
    task.capabilities !== null && !task.capabilities.webCodecs;
  const noAudioTrack = Boolean(task.probe && !task.probe.audio);

  const canConvert =
    Boolean(task.file && task.probe?.audio) &&
    !task.probing &&
    !task.running &&
    !(selectedFormat !== 'wav' && webCodecsUnsupported);

  const handleConvert = () => {
    if (!task.file || !task.probe?.audio) return;
    const bitrateKbps =
      selectedFormat === 'mp3'
        ? Number(mp3Bitrate)
        : selectedFormat === 'ogg'
          ? Number(oggBitrate)
          : selectedFormat === 'm4a'
            ? Number(m4aBitrate)
            : 0;

    void task.startJob({
      op: 'convertAudio',
      file: task.file,
      fileName: task.file.name,
      format: selectedFormat,
      bitrateKbps,
    });
  };

  return (
    <div className="space-y-6">
      <MediaSupportNotice capabilities={task.capabilities} />

      <FileDropzone
        accept=".wav,.flac,.m4a,.aac,.mp3,.ogg,.webm,.mp4,.mov,.mkv,audio/*,video/*"
        multiple={false}
        maxFiles={1}
        maxFileSizeMB={WARN_MEDIA_MB}
        largeFileWarningText={LARGE_MEDIA_WARNING_TEXT}
        helpText="WAV, FLAC, M4A, AAC, MP3, OGG, or video files — max 2 GB per file."
        onFiles={(files) => {
          void task.selectFile(files);
        }}
      />

      {task.probing && (
        <p className="text-sm text-slate-600" role="status">
          Reading audio tracks...
        </p>
      )}

      {task.file && task.probe && (
        <MediaInfoCard
          fileName={task.file.name}
          probe={task.probe}
          onRemove={task.running ? undefined : task.clearFile}
        />
      )}

      {noAudioTrack && (
        <MediaErrorAlert message="This file has no audio track to convert." />
      )}

      {task.file && task.probe?.audio && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-5 shadow-xs">
          <div>
            <span
              id={formatLabelId}
              className="block text-sm font-medium text-slate-700 mb-2"
            >
              Output format
            </span>
            <div
              role="radiogroup"
              aria-labelledby={formatLabelId}
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {formatOptions.map((opt) => {
                const selected = selectedFormat === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!opt.enabled}
                    onClick={() => setFormat(opt.id)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      !opt.enabled
                        ? 'border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed'
                        : selected
                          ? 'border-sky-700 bg-sky-700 text-white'
                          : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-semibold uppercase">
                      {opt.extension}
                    </span>
                    <span
                      className={`block text-xs ${
                        selected
                          ? 'text-sky-100'
                          : 'text-slate-600'
                      }`}
                    >
                      {opt.id === 'mp3'
                        ? 'Works everywhere'
                        : opt.id === 'wav'
                          ? '16-bit PCM'
                          : opt.id === 'ogg'
                            ? 'Opus'
                            : 'AAC'}
                    </span>
                  </button>
                );
              })}
            </div>
            {m4aOption && !m4aOption.enabled && m4aOption.disabledReason && (
              <p className="mt-2 text-xs text-slate-600">
                M4A unavailable: {m4aOption.disabledReason}
              </p>
            )}
          </div>

          {selectedFormat === 'mp3' && (
            <SegmentedToggle<Mp3Bitrate>
              label="MP3 bitrate"
              value={mp3Bitrate}
              onChange={setMp3Bitrate}
              options={[
                { value: '128', label: '128 kbps' },
                { value: '192', label: '192 kbps' },
                { value: '320', label: '320 kbps' },
              ]}
            />
          )}

          {selectedFormat === 'ogg' && (
            <SegmentedToggle<OggBitrate>
              label="OGG (Opus) bitrate"
              value={oggBitrate}
              onChange={setOggBitrate}
              options={[
                { value: '96', label: '96 kbps' },
                { value: '128', label: '128 kbps' },
                { value: '192', label: '192 kbps' },
              ]}
            />
          )}

          {selectedFormat === 'm4a' && (
            <SegmentedToggle<M4aBitrate>
              label="M4A (AAC) bitrate"
              value={m4aBitrate}
              onChange={setM4aBitrate}
              options={[
                { value: '128', label: '128 kbps' },
                { value: '192', label: '192 kbps' },
              ]}
            />
          )}

          {selectedFormat === 'wav' && (
            <p className="text-xs text-slate-600">
              Exports uncompressed 16-bit PCM WAV audio with no bitrate setting required.
            </p>
          )}

          <div className="pt-1">
            <button
              type="button"
              disabled={!canConvert}
              onClick={handleConvert}
              className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {task.running
                ? 'Converting audio...'
                : `Convert to ${selectedFormat.toUpperCase()}`}
            </button>
          </div>
        </div>
      )}

      <ConversionProgress
        active={task.running}
        progress={task.progress}
        label={`Converting audio to ${selectedFormat.toUpperCase()}...`}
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

export default withToolErrorBoundary(AudioConverter);
