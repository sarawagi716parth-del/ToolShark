import { useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  PDF_LARGE_WARNING_MB,
  validatePdfFileSizes,
} from '../../../lib/pdf/loadPdf';
import { resolvePdfErrorMessage } from '../../../lib/pdf/pdfLockMessage';
import { runPdfJob } from '../../../lib/pdf/pdfWorkerClient';
import { normalizeRotation } from '../../../lib/pdf/rotate';
import {
  formatBytes,
  outputFilename,
  triggerBlobDownload,
} from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import PdfErrorAlert from '../../ui/PdfErrorAlert';
import PdfThumbnailGrid from '../../ui/PdfThumbnailGrid';

function RotatePdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const handleFiles = (incoming: File[]) => {
    const picked = incoming[0];
    if (!picked) return;
    setError(null);
    setResultBlob(null);
    setPageCount(0);
    setRotations({});
    setSelectedPages(new Set());

    const sizeError = validatePdfFileSizes([picked]);
    if (sizeError) {
      setFile(null);
      setError(sizeError);
      return;
    }
    setFile(picked);
  };

  const rotatePagesBy = (pageNumbers: number[], delta: number) => {
    setResultBlob(null);
    setError(null);
    setRotations((prev) => {
      const next = { ...prev };
      for (const pageNum of pageNumbers) {
        const current = next[pageNum] ?? 0;
        next[pageNum] = normalizeRotation(current + delta);
      }
      return next;
    });
  };

  const allPages = Array.from({ length: pageCount }, (_, i) => i + 1);
  const selectedList = Array.from(selectedPages);

  const handleTogglePage = (pageNumber: number) => {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNumber)) {
        next.delete(pageNumber);
      } else {
        next.add(pageNumber);
      }
      return next;
    });
  };

  const hasAnyRotation = allPages.some((p) => (rotations[p] ?? 0) !== 0);

  const handleSave = async () => {
    if (!file || pageCount === 0) return;
    setError(null);
    setResultBlob(null);
    setProcessing(true);

    try {
      const buffer = await file.arrayBuffer();
      const deltas = allPages.map((p) => rotations[p] ?? 0);
      const res = await runPdfJob({
        op: 'rotate',
        file: buffer,
        deltas,
      });
      if (res.op !== 'rotate') throw new Error('Unexpected worker response.');
      setResultBlob(new Blob([res.data], { type: 'application/pdf' }));
    } catch (err) {
      setError(
        await resolvePdfErrorMessage(err, file, 'Failed to save rotated PDF.')
      );
    } finally {
      setProcessing(false);
    }
  };

  const downloadName = outputFilename(file?.name ?? 'document.pdf', 'rotated', 'pdf');

  return (
    <div className="space-y-6">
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
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 max-w-xs sm:max-w-md">
                {file.name}
              </p>
              <p className="text-xs text-slate-600">
                {formatBytes(file.size)}
                {pageCount > 0 && ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={processing || pageCount === 0}
                onClick={handleSave}
                className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                {processing ? 'Saving PDF...' : 'Apply & save PDF'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPageCount(0);
                  setRotations({});
                  setSelectedPages(new Set());
                  setResultBlob(null);
                  setError(null);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                Remove PDF
              </button>
            </div>
          </div>

          {pageCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => rotatePagesBy(allPages, -90)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                Rotate all left
              </button>
              <button
                type="button"
                onClick={() => rotatePagesBy(allPages, 90)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                Rotate all right
              </button>
              {selectedList.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => rotatePagesBy(selectedList, -90)}
                    className="rounded-lg border border-sky-600 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    Rotate selected left ({selectedList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => rotatePagesBy(selectedList, 90)}
                    className="rounded-lg border border-sky-600 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    Rotate selected right ({selectedList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPages(new Set())}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Clear selection
                  </button>
                </>
              )}
              {hasAnyRotation && (
                <button
                  type="button"
                  onClick={() => {
                    setRotations({});
                    setResultBlob(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Reset rotations
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}

      {resultBlob && (
        <section
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-slate-900">Rotated PDF ready</p>
            <p className="text-xs text-slate-700">
              {downloadName} &middot; {formatBytes(resultBlob.size)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerBlobDownload(resultBlob, downloadName)}
            className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 self-start sm:self-center"
          >
            Download {downloadName}
          </button>
        </section>
      )}

      <PdfThumbnailGrid
        file={file}
        selectable
        selectedPages={selectedPages}
        pageRotations={rotations}
        onTogglePage={handleTogglePage}
        onLoaded={({ pageCount: count }) => {
          setPageCount(count);
          setError(null);
        }}
        onError={(msg) => {
          setFile(null);
          setPageCount(0);
          setError(msg);
        }}
        renderActions={(pageNum) => (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => rotatePagesBy([pageNum], -90)}
              aria-label={`Rotate page ${pageNum} left`}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Rotate left
            </button>
            <button
              type="button"
              onClick={() => rotatePagesBy([pageNum], 90)}
              aria-label={`Rotate page ${pageNum} right`}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Rotate right
            </button>
          </div>
        )}
      />
    </div>
  );
}

export default withToolErrorBoundary(RotatePdf);
