import { useRef, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  loadPdfDocument,
  PDF_LARGE_WARNING_MB,
  validatePdfFileSizes,
} from '../../../lib/pdf/loadPdf';
import { MAX_MERGE_FILES } from '../../../lib/pdf/merge';
import { resolvePdfErrorMessage } from '../../../lib/pdf/pdfLockMessage';
import { runPdfJob } from '../../../lib/pdf/pdfWorkerClient';
import { formatBytes, triggerBlobDownload } from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import PdfErrorAlert from '../../ui/PdfErrorAlert';
import SortableFileList, { type SortableFileEntry } from '../../ui/SortableFileList';

interface MergeItem extends SortableFileEntry {
  pageCount: number | null;
}

function MergePdf() {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultPages, setResultPages] = useState<number>(0);

  const counterRef = useRef(0);

  const handleFiles = async (incoming: File[]) => {
    setError(null);
    setResultBlob(null);

    const existingTotal = items.reduce((sum, item) => sum + item.file.size, 0);
    const sizeError = validatePdfFileSizes(incoming, existingTotal);
    if (sizeError) {
      setError(sizeError);
      return;
    }

    const newItems: MergeItem[] = incoming.map((file) => {
      counterRef.current += 1;
      return {
        id: `merge-${Date.now()}-${counterRef.current}`,
        file,
        pageCount: null,
        metaText: 'Checking PDF...',
      };
    });

    setItems((prev) => [...prev, ...newItems]);

    // Read page counts cleanly using loadPdfDocument so encrypted/corrupt files surface immediately
    for (const entry of newItems) {
      try {
        const buffer = await entry.file.arrayBuffer();
        const doc = await loadPdfDocument(buffer);
        const count = doc.getPageCount();
        setItems((prev) =>
          prev.map((item) =>
            item.id === entry.id
              ? {
                  ...item,
                  pageCount: count,
                  metaText: `${count} ${count === 1 ? 'page' : 'pages'}`,
                }
              : item
          )
        );
      } catch (err) {
        const msg = await resolvePdfErrorMessage(
          err,
          entry.file,
          "This file doesn't look like a valid PDF."
        );
        setItems((prev) =>
          prev.map((item) =>
            item.id === entry.id
              ? { ...item, pageCount: null, metaText: undefined, error: msg }
              : item
          )
        );
      }
    }
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    setResultBlob(null);
    setError(null);
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (moved) {
        next.splice(toIndex, 0, moved);
      }
      return next;
    });
  };

  const handleRemove = (id: string) => {
    setResultBlob(null);
    setError(null);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAll = () => {
    setItems([]);
    setError(null);
    setResultBlob(null);
    setResultPages(0);
  };

  const hasInvalidItem = items.some((item) => Boolean(item.error));
  const totalKnownPages = items.reduce((sum, item) => sum + (item.pageCount ?? 0), 0);

  const handleMerge = async () => {
    setError(null);
    setResultBlob(null);

    if (items.length < 2) {
      setError('Add at least 2 PDF files to merge.');
      return;
    }

    const firstBroken = items.find((item) => item.error);
    if (firstBroken?.error) {
      setError(`${firstBroken.file.name}: ${firstBroken.error}`);
      return;
    }

    setProcessing(true);
    try {
      const buffers = await Promise.all(items.map((item) => item.file.arrayBuffer()));
      const res = await runPdfJob({ op: 'merge', files: buffers });
      if (res.op !== 'merge') {
        throw new Error('Unexpected worker response.');
      }
      const blob = new Blob([res.data], { type: 'application/pdf' });
      setResultBlob(blob);
      setResultPages(totalKnownPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDFs.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf,application/pdf"
        multiple
        maxFiles={MAX_MERGE_FILES}
        maxFileSizeMB={PDF_LARGE_WARNING_MB}
        currentCount={items.length}
        helpText="PDF files only. Up to 50 files, max 200 MB per file (500 MB total)."
        onFiles={handleFiles}
      />

      <SortableFileList
        items={items}
        itemLabel="PDF"
        onReorder={handleReorder}
        onRemove={handleRemove}
        onClearAll={handleClearAll}
      />

      {error && <PdfErrorAlert message={error} />}

      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={processing || items.length < 2 || hasInvalidItem}
            onClick={handleMerge}
            className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            {processing ? 'Merging PDFs...' : 'Merge PDFs'}
          </button>
          {items.length === 1 && (
            <span className="text-xs text-slate-600">
              Add at least one more PDF to merge.
            </span>
          )}
        </div>
      )}

      {resultBlob && (
        <section
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-slate-900">
              Merged PDF ready
            </p>
            <p className="text-xs text-slate-700">
              toolshark-merged.pdf &middot; {formatBytes(resultBlob.size)}
              {resultPages > 0 && ` · ${resultPages} ${resultPages === 1 ? 'page' : 'pages'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerBlobDownload(resultBlob, 'toolshark-merged.pdf')}
            className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 self-start sm:self-center"
          >
            Download toolshark-merged.pdf
          </button>
        </section>
      )}
    </div>
  );
}

export default withToolErrorBoundary(MergePdf);
