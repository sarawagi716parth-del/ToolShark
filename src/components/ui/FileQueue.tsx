import { useState } from 'react';
import { formatBytes, makeZip, percentSaved } from '../../lib/shared/files';

export type QueueStatus = 'waiting' | 'processing' | 'done' | 'error';

export interface QueuedFileItem {
  id: string;
  file: File;
  previewUrl: string | null;
  status: QueueStatus;
  resultBlob?: Blob;
  resultUrl?: string;
  outputName?: string;
  dimensions?: string;
  resultSizeLabel?: string;
  note?: string;
  error?: string;
}

export interface FileQueueProps {
  items: QueuedFileItem[];
  zipFilename: string;
  onRemove: (id: string) => void;
  onClear: () => void;
}

function triggerDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

const STATUS_BADGE: Record<QueueStatus, string> = {
  waiting: 'bg-slate-100 text-slate-700 border-slate-200',
  processing: 'bg-sky-100 text-sky-800 border-sky-200',
  done: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  error: 'bg-red-50 text-red-700 border-red-200',
};

export default function FileQueue({
  items,
  zipFilename,
  onRemove,
  onClear,
}: FileQueueProps) {
  const [zipping, setZipping] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  if (items.length === 0) {
    return null;
  }

  const doneItems = items.filter(
    (item) => item.status === 'done' && item.resultBlob && item.resultUrl
  );

  const handleDownloadAll = async () => {
    if (doneItems.length === 0) return;
    setZipError(null);
    if (doneItems.length === 1) {
      const single = doneItems[0];
      triggerDownload(
        single.resultUrl!,
        single.outputName ?? single.file.name
      );
      return;
    }

    setZipping(true);
    try {
      const zipBlob = await makeZip(
        doneItems.map((item) => ({
          name: item.outputName ?? item.file.name,
          data: item.resultBlob!,
        }))
      );
      const url = URL.createObjectURL(zipBlob);
      triggerDownload(url, zipFilename);
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setZipError(
        err instanceof Error ? err.message : 'Failed to create ZIP archive.'
      );
    } finally {
      setZipping(false);
    }
  };

  return (
    <section aria-label="File queue" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800">
          {items.length} {items.length === 1 ? 'file' : 'files'}
          {doneItems.length > 0 && ` (${doneItems.length} ready)`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {doneItems.length > 0 && (
            <button
              type="button"
              disabled={zipping}
              onClick={handleDownloadAll}
              className="rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {zipping
                ? 'Creating ZIP...'
                : doneItems.length === 1
                  ? 'Download'
                  : `Download all (${doneItems.length} ZIP)`}
            </button>
          )}
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Clear all
          </button>
        </div>
      </div>

      {zipError && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {zipError}
        </p>
      )}

      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs">
        {items.map((item) => {
          const saved =
            item.status === 'done' && item.resultBlob
              ? percentSaved(item.file.size, item.resultBlob.size)
              : null;

          return (
            <li
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.resultUrl || item.previewUrl ? (
                  <img
                    src={(item.resultUrl ?? item.previewUrl)!}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-md border border-slate-200 object-cover bg-slate-100"
                  />
                ) : (
                  <div className="h-12 w-12 shrink-0 rounded-md border border-slate-200 bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-500">
                    FILE
                  </div>
                )}

                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-slate-900 max-w-[200px] sm:max-w-xs">
                      {item.outputName ?? item.file.name}
                    </p>
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_BADGE[item.status]}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    Original: {formatBytes(item.file.size)}
                    {item.status === 'done' && item.resultBlob && (
                      <>
                        {' '}
                        &rarr;{' '}
                        <span className="font-semibold text-slate-900">
                          {item.resultSizeLabel ?? formatBytes(item.resultBlob.size)}
                        </span>
                        {saved !== null && (
                          <span className="ml-1 text-emerald-700 font-medium">
                            ({saved >= 0 ? `${saved}% saved` : `+${Math.abs(saved)}%`})
                          </span>
                        )}
                      </>
                    )}
                    {item.dimensions && (
                      <span className="ml-2 text-slate-500">{item.dimensions}</span>
                    )}
                  </p>

                  {item.note && (
                    <p className="text-xs text-sky-800">{item.note}</p>
                  )}
                  {item.error && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      {item.error}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {item.status === 'done' && item.resultUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(
                        item.resultUrl!,
                        item.outputName ?? item.file.name
                      )
                    }
                    className="rounded-lg border border-sky-600 bg-white px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    Download
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
