import { useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  type ExifSummary,
  readExifSummary,
} from '../../../lib/image/exifMetadata';
import {
  stripJpegMetadata,
  stripPngMetadata,
} from '../../../lib/image/stripMetadata';
import { runImageJob } from '../../../lib/image/workerClient';
import { formatBytes, outputFilename } from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import FileQueue from '../../ui/FileQueue';
import { useFileQueue } from '../../ui/useFileQueue';

interface ExifInspectRecord {
  filename: string;
  before: ExifSummary;
  trailingBytesRemoved: number;
  afterClean: boolean;
}

function isJpeg(file: File): boolean {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return mime === 'image/jpeg' || name.endsWith('.jpg') || name.endsWith('.jpeg');
}

function isPng(file: File): boolean {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return mime === 'image/png' || name.endsWith('.png');
}

function ExifRemover() {
  const { items, addFiles, updateItem, removeItem, clearAll } = useFileQueue();
  const [reports, setReports] = useState<Record<string, ExifInspectRecord>>({});

  const handleFiles = async (files: File[]) => {
    const added = addFiles(files, true);

    for (const entry of added) {
      updateItem(entry.id, { status: 'processing', error: undefined, note: undefined });
      try {
        const before = await readExifSummary(entry.file);
        let cleanBlob: Blob;
        let note: string;
        let trailingBytesRemoved = 0;

        if (isJpeg(entry.file)) {
          const bytes = new Uint8Array(await entry.file.arrayBuffer());
          const stripped = stripJpegMetadata(bytes);
          trailingBytesRemoved = stripped.trailingBytesRemoved;

          if (before.orientation !== null && before.orientation !== 1) {
            const reencoded = await runImageJob({
              op: 'encode',
              file: entry.file,
              fileType: entry.file.type,
              outputMime: 'image/jpeg',
              quality: 0.92,
            });
            cleanBlob = reencoded.blob;
            note = `Photo had EXIF orientation ${before.orientation}; re-encoded upright so it will not appear rotated.`;
          } else {
            const copy = new Uint8Array(stripped.bytes.byteLength);
            copy.set(stripped.bytes);
            cleanBlob = new Blob([copy], { type: 'image/jpeg' });
            note = 'Losslessly stripped EXIF/XMP/IPTC/COM without re-encoding pixels.';
          }

          if (trailingBytesRemoved > 0) {
            note += ` Also removed ${formatBytes(trailingBytesRemoved)} of extra data hidden after the image (for example a motion photo video or extra pictures).`;
          }
        } else if (isPng(entry.file)) {
          const bytes = new Uint8Array(await entry.file.arrayBuffer());
          const stripped = stripPngMetadata(bytes);
          const copy = new Uint8Array(stripped.byteLength);
          copy.set(stripped);
          cleanBlob = new Blob([copy], { type: 'image/png' });
          note = 'Losslessly stripped eXIf and text chunks without re-encoding pixels.';
        } else {
          const reencoded = await runImageJob({
            op: 'encode',
            file: entry.file,
            fileType: entry.file.type,
            outputMime: entry.file.type === 'image/webp' ? 'image/webp' : 'image/png',
            quality: 0.92,
          });
          cleanBlob = reencoded.blob;
          note = 'Re-encoded through canvas to strip metadata.';
        }

        const after = await readExifSummary(cleanBlob);
        const afterClean = !after.hasMetadata;

        setReports((prev) => ({
          ...prev,
          [entry.id]: {
            filename: entry.file.name,
            before,
            trailingBytesRemoved,
            afterClean,
          },
        }));

        updateItem(entry.id, {
          status: 'done',
          resultBlob: cleanBlob,
          outputName: outputFilename(entry.file.name, 'clean'),
          note: `${note} ${
            afterClean ? 'Verified output: No metadata found.' : 'Warning: some tags could not be removed.'
          }`,
        });
      } catch (err) {
        updateItem(entry.id, {
          status: 'error',
          error:
            err instanceof Error ? err.message : 'Failed to strip metadata.',
        });
      }
    }
  };

  const handleRemove = (id: string) => {
    removeItem(id);
    setReports((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleClear = () => {
    clearAll();
    setReports({});
  };

  const reportList = items
    .map((item) => ({ id: item.id, report: reports[item.id] }))
    .filter((entry): entry is { id: string; report: ExifInspectRecord } =>
      Boolean(entry.report)
    );

  return (
    <div className="space-y-6">
      <FileDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple={true}
        maxFiles={20}
        maxFileSizeMB={50}
        currentCount={items.length}
        helpText="Supports JPEG, PNG, and WebP. JPEG (orientation 1) and PNG are stripped losslessly."
        onFiles={(files) => void handleFiles(files)}
      />

      {reportList.length > 0 && (
        <section aria-label="Metadata inspection results" className="space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Metadata found before removal
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reportList.map(({ id, report }) => {
              const b = report.before;
              const hasAnyBefore = b.hasMetadata || report.trailingBytesRemoved > 0;
              return (
                <div
                  key={id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {report.filename}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        report.afterClean
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {report.afterClean
                        ? 'Cleaned: No metadata found'
                        : 'Check output'}
                    </span>
                  </div>

                  {b.hasGps && (
                    <p
                      role="alert"
                      className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800"
                    >
                      This photo contains your location.
                    </p>
                  )}

                  {!hasAnyBefore ? (
                    <p className="text-xs text-slate-600">
                      No metadata found in original file.
                    </p>
                  ) : (
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                      <dt className="text-slate-500">Camera</dt>
                      <dd className="text-slate-900 font-medium break-words">
                        {b.camera ?? '—'}
                      </dd>
                      <dt className="text-slate-500">Date taken</dt>
                      <dd className="text-slate-900 font-medium">
                        {b.dateTaken ?? '—'}
                      </dd>
                      <dt className="text-slate-500">GPS location</dt>
                      <dd className="text-slate-900 font-medium break-words">
                        {b.gps ?? '—'}
                      </dd>
                      <dt className="text-slate-500">Software</dt>
                      <dd className="text-slate-900 font-medium break-words">
                        {b.software ?? '—'}
                      </dd>
                      <dt className="text-slate-500">Other tags</dt>
                      <dd className="text-slate-900 font-medium">
                        {b.otherTagCount}
                      </dd>
                      {report.trailingBytesRemoved > 0 && (
                        <>
                          <dt className="text-slate-500">Extra embedded data</dt>
                          <dd className="text-red-700 font-semibold">
                            {formatBytes(report.trailingBytesRemoved)}
                          </dd>
                        </>
                      )}
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <FileQueue
        items={items}
        zipFilename="toolshark-exif-cleaned.zip"
        onRemove={handleRemove}
        onClear={handleClear}
      />
    </div>
  );
}

export default withToolErrorBoundary(ExifRemover);
