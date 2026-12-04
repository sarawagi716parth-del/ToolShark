import { useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import type {
  CompressionLevel,
  CompressionMode,
  CompressPdfResult,
} from '../../../lib/pdf/compress/types';
import {
  PDF_LARGE_WARNING_MB,
  validatePdfFileSizes,
} from '../../../lib/pdf/loadPdf';
import { resolvePdfErrorMessage } from '../../../lib/pdf/pdfLockMessage';
import { runPdfJob } from '../../../lib/pdf/pdfWorkerClient';
import {
  formatBytes,
  outputFilename,
  percentSaved,
  triggerBlobDownload,
} from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import NumberField from '../../ui/NumberField';
import PdfErrorAlert from '../../ui/PdfErrorAlert';
import SegmentedToggle from '../../ui/SegmentedToggle';

const PRESET_TARGETS = [
  { kb: 100, label: '100 KB' },
  { kb: 200, label: '200 KB' },
  { kb: 500, label: '500 KB' },
  { kb: 1000, label: '1 MB' },
] as const;

function CompressPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<CompressionMode>('level');
  const [level, setLevel] = useState<CompressionLevel>('recommended');
  const [targetKbStr, setTargetKbStr] = useState('200');
  const [targetKbParsed, setTargetKbParsed] = useState<number | null>(200);

  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [stats, setStats] = useState<Omit<CompressPdfResult, 'bytes'> | null>(null);

  const handleFiles = (incoming: File[]) => {
    const picked = incoming[0];
    if (!picked) return;
    setError(null);
    setResultBlob(null);
    setStats(null);

    const sizeError = validatePdfFileSizes([picked]);
    if (sizeError) {
      setFile(null);
      setError(sizeError);
      return;
    }
    setFile(picked);
  };

  const targetError =
    mode === 'target' &&
    (targetKbParsed === null || !Number.isFinite(targetKbParsed) || targetKbParsed <= 0)
      ? 'Enter a target size above 0 KB'
      : null;

  const handleCompress = async () => {
    if (!file || targetError) return;
    setError(null);
    setResultBlob(null);
    setStats(null);
    setProcessing(true);
    setProgressText('Scanning PDF images...');

    try {
      const buffer = await file.arrayBuffer();
      const res = await runPdfJob(
        {
          op: 'compress',
          file: buffer,
          options:
            mode === 'level'
              ? { mode: 'level', level }
              : { mode: 'target', targetKB: targetKbParsed ?? 200 },
        },
        (current, total) => {
          setProgressText(`Compressing image ${current} of ${total}`);
        }
      );

      if (res.op !== 'compress') {
        throw new Error('Unexpected worker response.');
      }

      setResultBlob(new Blob([res.data], { type: 'application/pdf' }));
      setStats(res.result);
    } catch (err) {
      setError(
        await resolvePdfErrorMessage(err, file, 'Failed to compress PDF.')
      );
    } finally {
      setProcessing(false);
      setProgressText(null);
    }
  };

  const downloadName = outputFilename(
    file?.name ?? 'document.pdf',
    'compressed',
    'pdf'
  );

  const skipSummary = stats
    ? Object.entries(stats.skipReasons)
        .map(([reason, count]) => `${count} ${reason}`)
        .join(', ')
    : '';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <SegmentedToggle<CompressionMode>
          label="Compression mode"
          value={mode}
          onChange={(val) => {
            setMode(val);
            setResultBlob(null);
            setStats(null);
            setError(null);
          }}
          options={[
            { value: 'level', label: 'Level' },
            { value: 'target', label: 'Target size' },
          ]}
        />

        {mode === 'level' ? (
          <SegmentedToggle<CompressionLevel>
            label="Compression level"
            value={level}
            onChange={(val) => {
              setLevel(val);
              setResultBlob(null);
              setStats(null);
            }}
            options={[
              { value: 'light', label: 'Light (2400 px)' },
              { value: 'recommended', label: 'Recommended (1600 px)' },
              { value: 'strong', label: 'Strong (1100 px)' },
            ]}
          />
        ) : (
          <div className="space-y-3">
            <div>
              <span className="block text-sm font-medium text-slate-700 mb-1.5">
                Quick target presets
              </span>
              <div className="flex flex-wrap gap-2">
                {PRESET_TARGETS.map((preset) => {
                  const active = targetKbParsed === preset.kb;
                  return (
                    <button
                      key={preset.kb}
                      type="button"
                      onClick={() => {
                        setTargetKbStr(String(preset.kb));
                        setTargetKbParsed(preset.kb);
                        setResultBlob(null);
                        setStats(null);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Under {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="max-w-xs">
              <NumberField
                label="Custom target size"
                suffix="KB"
                value={targetKbStr}
                error={targetError}
                onChange={(raw, parsed) => {
                  setTargetKbStr(raw);
                  setTargetKbParsed(parsed);
                  setResultBlob(null);
                  setStats(null);
                }}
              />
            </div>
          </div>
        )}
      </div>

      <FileDropzone
        accept=".pdf,application/pdf"
        multiple={false}
        maxFiles={1}
        maxFileSizeMB={PDF_LARGE_WARNING_MB}
        currentCount={file ? 1 : 0}
        helpText="One PDF file at a time, max 200 MB."
        onFiles={handleFiles}
      />

      {file && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 max-w-xs sm:max-w-md">
              {file.name}
            </p>
            <p className="text-xs text-slate-600">Original: {formatBytes(file.size)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={processing || Boolean(targetError)}
              onClick={handleCompress}
              className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {processing ? 'Compressing...' : 'Compress PDF'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setResultBlob(null);
                setStats(null);
                setError(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Remove PDF
            </button>
          </div>
        </div>
      )}

      {processing && progressText && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-medium text-sky-900"
        >
          {progressText}
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}

      {resultBlob && stats && (
        <section
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                Compressed PDF ready
              </p>
              <p className="text-xs text-slate-700">
                {formatBytes(stats.originalBytes)} &rarr;{' '}
                <span className="font-semibold text-slate-900">
                  {formatBytes(stats.compressedBytes)}
                </span>
                {stats.compressedBytes < stats.originalBytes && (
                  <span className="ml-1.5 font-semibold text-emerald-700">
                    ({percentSaved(stats.originalBytes, stats.compressedBytes)}% saved)
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-600">
                {stats.recompressedCount}{' '}
                {stats.recompressedCount === 1 ? 'image' : 'images'} re-compressed
                {stats.skippedCount > 0 &&
                  ` · ${stats.skippedCount} skipped${
                    skipSummary ? ` (${skipSummary})` : ''
                  }`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => triggerBlobDownload(resultBlob, downloadName)}
              className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 self-start sm:self-center"
            >
              Download {downloadName}
            </button>
          </div>

          {stats.notice && (
            <p
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
            >
              {stats.notice}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export default withToolErrorBoundary(CompressPdf);
