import { useEffect, useId, useRef, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  PDF_LARGE_WARNING_MB,
  validatePdfFileSizes,
} from '../../../lib/pdf/loadPdf';
import { parsePageRanges } from '../../../lib/pdf/pageRanges';
import { openPdfJsDocument, renderPdfJsPage } from '../../../lib/pdf/pdfjs';
import { computeRenderScale } from '../../../lib/pdf/renderScale';
import {
  formatBytes,
  makeZip,
  outputFilename,
  triggerBlobDownload,
} from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import SegmentedToggle from '../../ui/SegmentedToggle';

type OutputImageFormat = 'jpg' | 'png';
type ResolutionDpi = '72' | '150' | '300';
type PageSelectionMode = 'all' | 'range';

interface RenderedPageResult {
  pageNumber: number;
  filename: string;
  blob: Blob;
  url: string;
  width: number;
  height: number;
  reduced: boolean;
}

function getFileStem(name: string): string {
  const clean = name.trim() || 'document.pdf';
  const dot = clean.lastIndexOf('.');
  return dot > 0 ? clean.slice(0, dot) : clean;
}

function PdfToJpg() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [format, setFormat] = useState<OutputImageFormat>('jpg');
  const [quality, setQuality] = useState(0.9);
  const [dpi, setDpi] = useState<ResolutionDpi>('150');
  const [pageMode, setPageMode] = useState<PageSelectionMode>('all');
  const [rangeInput, setRangeInput] = useState('1-');

  const [loadingPdf, setLoadingPdf] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<RenderedPageResult[]>([]);
  const [zipping, setZipping] = useState(false);

  const resultsRef = useRef<RenderedPageResult[]>([]);
  resultsRef.current = results;
  const runIdRef = useRef(0);
  const rangeEditedRef = useRef(false);

  const rangeId = useId();
  const qualityId = useId();

  const clearResults = () => {
    for (const item of resultsRef.current) {
      URL.revokeObjectURL(item.url);
    }
    resultsRef.current = [];
    setResults([]);
    setNotices([]);
  };

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      for (const item of resultsRef.current) {
        URL.revokeObjectURL(item.url);
      }
    };
  }, []);

  const handleFiles = async (incoming: File[]) => {
    const selected = incoming[0];
    if (!selected) return;

    runIdRef.current += 1;
    rangeEditedRef.current = false;
    clearResults();
    setError(null);
    setPageCount(0);

    const sizeError = validatePdfFileSizes([selected]);
    if (sizeError) {
      setFile(null);
      setError(sizeError);
      return;
    }

    setFile(selected);
    setLoadingPdf(true);

    try {
      const buffer = await selected.arrayBuffer();
      const doc = await openPdfJsDocument(buffer);
      const numPages = doc.numPages;
      await doc.loadingTask.destroy();

      setPageCount(numPages);
      if (!rangeEditedRef.current) {
        setRangeInput(`1-${numPages}`);
      }
    } catch (err) {
      setFile(null);
      setError(
        err instanceof Error ? err.message : "This file doesn't look like a valid PDF."
      );
    } finally {
      setLoadingPdf(false);
    }
  };

  const rangeCheck =
    pageCount > 0 && pageMode === 'range'
      ? parsePageRanges(rangeInput, pageCount)
      : pageCount > 0
        ? { pages: Array.from({ length: pageCount }, (_, i) => i + 1) }
        : null;

  const handleRender = async () => {
    if (!file || pageCount === 0 || !rangeCheck) return;
    if ('error' in rangeCheck) {
      setError(rangeCheck.error);
      return;
    }

    const targetPages = rangeCheck.pages;
    if (targetPages.length === 0) {
      setError('Select at least 1 page to render.');
      return;
    }

    const myRunId = runIdRef.current + 1;
    runIdRef.current = myRunId;

    clearResults();
    setError(null);
    setRendering(true);

    const targetDpi = Number(dpi);
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const ext = format === 'png' ? 'png' : 'jpg';
    const padDigits = Math.max(2, String(pageCount).length);
    const stem = getFileStem(file.name);

    let doc = null;
    const canvas = document.createElement('canvas');

    try {
      const buffer = await file.arrayBuffer();
      if (runIdRef.current !== myRunId) return;

      doc = await openPdfJsDocument(buffer);
      const nextNotices: string[] = [];

      for (let i = 0; i < targetPages.length; i += 1) {
        if (runIdRef.current !== myRunId) break;
        const pageNum = targetPages[i];
        setProgressText(`Rendering page ${i + 1} of ${targetPages.length}`);

        const page = await doc.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const scaleInfo = computeRenderScale(
          baseViewport.width,
          baseViewport.height,
          targetDpi
        );

        await renderPdfJsPage(page, canvas, scaleInfo.scale);
        page.cleanup();

        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(
            (b) => resolve(b),
            mime,
            format === 'jpg' ? quality : undefined
          );
        });

        // Release backing store before next page to keep memory bounded
        canvas.width = 0;
        canvas.height = 0;

        if (!blob) {
          throw new Error(`Could not encode page ${pageNum}.`);
        }

        if (runIdRef.current !== myRunId) break;

        if (scaleInfo.reduced) {
          nextNotices.push(
            `Page ${pageNum} was rendered at a lower resolution because it's very large.`
          );
        }

        const filename = `${stem}-page-${String(pageNum).padStart(padDigits, '0')}.${ext}`;
        const url = URL.createObjectURL(blob);
        const entry: RenderedPageResult = {
          pageNumber: pageNum,
          filename,
          blob,
          url,
          width: scaleInfo.pixelWidth,
          height: scaleInfo.pixelHeight,
          reduced: scaleInfo.reduced,
        };

        setResults((prev) => [...prev, entry]);

        // Yield to event loop so UI updates and scrolling remain responsive
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }

      if (runIdRef.current === myRunId) {
        setNotices(nextNotices);
      }
    } catch (err) {
      if (runIdRef.current === myRunId) {
        setError(
          err instanceof Error ? err.message : 'Failed to render PDF pages.'
        );
      }
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      if (doc) {
        await doc.loadingTask.destroy();
      }
      if (runIdRef.current === myRunId) {
        setRendering(false);
        setProgressText(null);
      }
    }
  };

  const handleDownloadAllZip = async () => {
    if (results.length === 0) return;
    if (results.length === 1) {
      triggerBlobDownload(results[0].blob, results[0].filename);
      return;
    }
    setZipping(true);
    setError(null);
    try {
      const zipBlob = await makeZip(
        results.map((item) => ({ name: item.filename, data: item.blob }))
      );
      const zipName = outputFilename(file?.name ?? 'document.pdf', 'pages', 'zip');
      triggerBlobDownload(zipBlob, zipName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ZIP archive.');
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SegmentedToggle<OutputImageFormat>
            label="Output format"
            value={format}
            onChange={(val) => setFormat(val)}
            options={[
              { value: 'jpg', label: 'JPG' },
              { value: 'png', label: 'PNG' },
            ]}
          />

          <SegmentedToggle<ResolutionDpi>
            label="Resolution"
            value={dpi}
            onChange={(val) => setDpi(val)}
            options={[
              { value: '72', label: '72 DPI' },
              { value: '150', label: '150 DPI' },
              { value: '300', label: '300 DPI' },
            ]}
          />

          <SegmentedToggle<PageSelectionMode>
            label="Pages"
            value={pageMode}
            onChange={(val) => {
              setPageMode(val);
              setError(null);
            }}
            options={[
              { value: 'all', label: 'All pages' },
              { value: 'range', label: 'Custom range' },
            ]}
          />
        </div>

        {format === 'jpg' && (
          <div className="max-w-xs">
            <label
              htmlFor={qualityId}
              className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1"
            >
              <span>JPG quality</span>
              <span className="font-mono text-xs text-slate-600">
                {Math.round(quality * 100)}%
              </span>
            </label>
            <input
              id={qualityId}
              type="range"
              min={0.5}
              max={1}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-sky-600"
            />
          </div>
        )}

        {pageMode === 'range' && (
          <div className="max-w-md">
            <label
              htmlFor={rangeId}
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Page range
            </label>
            <input
              id={rangeId}
              type="text"
              value={rangeInput}
              onChange={(e) => {
                rangeEditedRef.current = true;
                setRangeInput(e.target.value);
                setError(null);
              }}
              placeholder="e.g. 1-3, 5, 8-"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
            />
            {rangeCheck && 'error' in rangeCheck && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {rangeCheck.error}
              </p>
            )}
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
            <p className="text-xs text-slate-600">
              {formatBytes(file.size)}
              {pageCount > 0 && ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`}
              {loadingPdf && ' · Inspecting PDF...'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loadingPdf || rendering || pageCount === 0 || (rangeCheck !== null && 'error' in rangeCheck)}
              onClick={handleRender}
              className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {rendering ? progressText ?? 'Rendering...' : 'Convert to images'}
            </button>
            <button
              type="button"
              onClick={() => {
                runIdRef.current += 1;
                setRendering(false);
                setProgressText(null);
                clearResults();
                setFile(null);
                setPageCount(0);
                setError(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Remove PDF
            </button>
          </div>
        </div>
      )}

      {rendering && progressText && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-medium text-sky-900"
        >
          {progressText}
        </div>
      )}

      {notices.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 space-y-1"
        >
          {notices.map((msg, idx) => (
            <p key={idx}>{msg}</p>
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {results.length > 0 && (
        <section aria-label="Rendered page images" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-800">
              {results.length} {results.length === 1 ? 'image' : 'images'} ready
            </p>
            <button
              type="button"
              disabled={zipping || rendering}
              onClick={handleDownloadAllZip}
              className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {zipping
                ? 'Creating ZIP...'
                : results.length === 1
                  ? 'Download image'
                  : `Download all (${results.length} ZIP)`}
            </button>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {results.map((item) => (
              <li
                key={item.pageNumber}
                className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5 shadow-xs"
              >
                <div className="h-44 w-full overflow-hidden rounded-lg border border-slate-100 bg-slate-50 flex items-center justify-center">
                  <img
                    src={item.url}
                    alt={`Page ${item.pageNumber}`}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {item.filename}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {item.width} &times; {item.height} px &middot;{' '}
                      {formatBytes(item.blob.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(item.blob, item.filename)}
                    className="shrink-0 rounded-lg border border-sky-600 bg-white px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    Download
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default withToolErrorBoundary(PdfToJpg);
