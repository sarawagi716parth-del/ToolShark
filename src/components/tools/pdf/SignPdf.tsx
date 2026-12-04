import { useEffect, useId, useRef, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  PDF_LARGE_WARNING_MB,
  validatePdfFileSizes,
} from '../../../lib/pdf/loadPdf';
import {
  openPdfJsDocument,
  type PdfJsDocument,
  type PdfRenderTaskHandle,
  renderPdfJsPage,
} from '../../../lib/pdf/pdfjs';
import { resolvePdfErrorMessage } from '../../../lib/pdf/pdfLockMessage';
import { runPdfJob } from '../../../lib/pdf/pdfWorkerClient';
import { formatSignatureDate } from '../../../lib/pdf/sign/signPdf';
import {
  formatBytes,
  outputFilename,
  triggerBlobDownload,
} from '../../../lib/shared/files';
import '../../../styles/signatureFonts.css';
import FileDropzone from '../../ui/FileDropzone';
import PdfErrorAlert from '../../ui/PdfErrorAlert';
import PdfThumbnailGrid from '../../ui/PdfThumbnailGrid';
import SignatureCreator, { type CreatedSignature } from './SignatureCreator';

interface PlacedSignatureItem {
  id: string;
  kind: 'signature';
  pageNumber: number;
  signature: CreatedSignature;
  x: number; // CSS px at renderScale
  y: number;
  width: number;
  height: number;
  renderScale: number;
}

interface PlacedDateItem {
  id: string;
  kind: 'date';
  pageNumber: number;
  text: string;
  fontSize: number;
  x: number;
  y: number;
  width: number;
  height: number;
  renderScale: number;
}

type PlacedItem = PlacedSignatureItem | PlacedDateItem;

interface InteractionDrag {
  id: string;
  mode: 'move' | 'resize';
  startClientX: number;
  startClientY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
}

function SignPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageJumpStr, setPageJumpStr] = useState('1');
  const [showThumbnails, setShowThumbnails] = useState(true);

  const [activeSignature, setActiveSignature] =
    useState<CreatedSignature | null>(null);
  const [dateFontSize, setDateFontSize] = useState(14);
  const [placements, setPlacements] = useState<PlacedItem[]>([]);

  const [stageSize, setStageSize] = useState({ width: 0, height: 0, scale: 1 });
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const docRef = useRef<PdfJsDocument | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const pageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<PdfRenderTaskHandle | null>(null);
  const dragRef = useRef<InteractionDrag | null>(null);
  const itemCounterRef = useRef(0);

  const [containerWidth, setContainerWidth] = useState(680);
  const pageInputId = useId();
  const dateSizeId = useId();

  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width && width > 100) {
        setContainerWidth(Math.floor(width));
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [file, pageCount]);

  useEffect(() => {
    setPageJumpStr(String(currentPage));
  }, [currentPage]);

  useEffect(() => {
    if (!file) {
      if (docRef.current) {
        void docRef.current.loadingTask.destroy();
        docRef.current = null;
      }
      setPageCount(0);
      setStageSize({ width: 0, height: 0, scale: 1 });
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const buffer = await file.arrayBuffer();
        if (cancelled) return;
        const doc = await openPdfJsDocument(buffer);
        if (cancelled) {
          void doc.loadingTask.destroy();
          return;
        }
        if (docRef.current) {
          void docRef.current.loadingTask.destroy();
        }
        docRef.current = doc;
        setPageCount(doc.numPages);
        setCurrentPage(1);
      } catch (err) {
        if (!cancelled) {
          setFile(null);
          setPageCount(0);
          setError(
            err instanceof Error ? err.message : "This file doesn't look like a valid PDF."
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      if (docRef.current) {
        void docRef.current.loadingTask.destroy();
        docRef.current = null;
      }
    };
  }, [file]);

  // Render the active single page large to fit container width cleanly
  useEffect(() => {
    const doc = docRef.current;
    const canvas = pageCanvasRef.current;
    if (!doc || !canvas || pageCount === 0 || currentPage < 1 || currentPage > pageCount) {
      return;
    }

    let cancelled = false;
    (async () => {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        try {
          await renderTaskRef.current.promise;
        } catch {
          // Expected RenderingCancelledException
        }
        renderTaskRef.current = null;
      }
      if (cancelled) return;

      try {
        const page = await doc.getPage(currentPage);
        if (cancelled) {
          page.cleanup();
          return;
        }
        const baseViewport = page.getViewport({ scale: 1 });
        const maxCssW = Math.max(260, containerWidth - 4);
        const cssScale =
          baseViewport.width > 0 ? Math.min(2, maxCssW / baseViewport.width) : 1;
        const cssW = Math.round(baseViewport.width * cssScale);
        const cssH = Math.round(baseViewport.height * cssScale);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
        setStageSize({ width: cssW, height: cssH, scale: cssScale });

        await renderPdfJsPage(page, canvas, cssScale * dpr, (task) => {
          renderTaskRef.current = task;
        });
        renderTaskRef.current = null;
        page.cleanup();
      } catch {
        renderTaskRef.current = null;
      }
    })();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [pageCount, currentPage, containerWidth]);

  const handleFiles = (incoming: File[]) => {
    const picked = incoming[0];
    if (!picked) return;
    setError(null);
    setResultBlob(null);
    setPlacements([]);

    const sizeError = validatePdfFileSizes([picked]);
    if (sizeError) {
      setFile(null);
      setError(sizeError);
      return;
    }
    setFile(picked);
  };

  const handlePlaceSignature = () => {
    if (!activeSignature || stageSize.width <= 0) return;
    setResultBlob(null);
    setError(null);
    itemCounterRef.current += 1;

    const targetW = Math.min(180, Math.max(80, Math.round(stageSize.width * 0.32)));
    const aspect =
      activeSignature.width > 0
        ? activeSignature.height / activeSignature.width
        : 0.35;
    const targetH = Math.max(24, Math.round(targetW * aspect));
    const x = Math.max(0, Math.round((stageSize.width - targetW) / 2));
    const y = Math.max(0, Math.round((stageSize.height - targetH) / 2));

    setPlacements((prev) => [
      ...prev,
      {
        id: `sig-${Date.now()}-${itemCounterRef.current}`,
        kind: 'signature',
        pageNumber: currentPage,
        signature: activeSignature,
        x,
        y,
        width: targetW,
        height: targetH,
        renderScale: stageSize.scale,
      },
    ]);
  };

  const handlePlaceDate = () => {
    if (stageSize.width <= 0) return;
    setResultBlob(null);
    setError(null);
    itemCounterRef.current += 1;

    const text = formatSignatureDate();
    const boxH = Math.max(16, Math.round(dateFontSize * 1.35 * stageSize.scale));
    const boxW = Math.max(70, Math.round(text.length * dateFontSize * 0.62 * stageSize.scale));
    const x = Math.max(0, Math.round((stageSize.width - boxW) / 2));
    const y = Math.max(0, Math.round(stageSize.height * 0.62));

    setPlacements((prev) => [
      ...prev,
      {
        id: `date-${Date.now()}-${itemCounterRef.current}`,
        kind: 'date',
        pageNumber: currentPage,
        text,
        fontSize: dateFontSize,
        x,
        y,
        width: boxW,
        height: boxH,
        renderScale: stageSize.scale,
      },
    ]);
  };

  const startItemDrag = (
    e: React.PointerEvent<HTMLElement>,
    item: PlacedItem,
    mode: 'move' | 'resize'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    // Express current item in active stage scale coordinates before dragging
    const ratio = item.renderScale > 0 ? stageSize.scale / item.renderScale : 1;
    dragRef.current = {
      id: item.id,
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x * ratio,
      origY: item.y * ratio,
      origW: item.width * ratio,
      origH: item.height * ratio,
    };
  };

  const moveItemDrag = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    e.preventDefault();
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    setPlacements((prev) =>
      prev.map((item) => {
        if (item.id !== drag.id) return item;
        if (drag.mode === 'move') {
          const nextX = Math.max(0, Math.min(stageSize.width - drag.origW, drag.origX + dx));
          const nextY = Math.max(0, Math.min(stageSize.height - drag.origH, drag.origY + dy));
          return {
            ...item,
            x: nextX,
            y: nextY,
            width: drag.origW,
            height: drag.origH,
            renderScale: stageSize.scale,
          };
        }

        // Resize corner keeps signature aspect ratio locked cleanly
        const aspect = drag.origH / Math.max(1, drag.origW);
        const maxW = Math.max(36, stageSize.width - drag.origX);
        const rawW = Math.max(36, Math.min(maxW, drag.origW + dx));
        const nextH = Math.max(18, rawW * aspect);
        const clampedH = Math.min(nextH, Math.max(18, stageSize.height - drag.origY));
        const finalW = clampedH / Math.max(0.05, aspect);

        return {
          ...item,
          x: drag.origX,
          y: drag.origY,
          width: finalW,
          height: clampedH,
          renderScale: stageSize.scale,
        };
      })
    );
    setResultBlob(null);
  };

  const endItemDrag = () => {
    dragRef.current = null;
  };

  const handleSaveSigned = async () => {
    if (!file || placements.length === 0) return;
    setError(null);
    setResultBlob(null);
    setProcessing(true);

    try {
      const pdfBuffer = await file.arrayBuffer();
      const imageMap = new Map<string, number>();
      const imageBytesList: ArrayBuffer[] = [];

      const signatures: Array<{
        id: string;
        pageNumber: number;
        imageIndex: number;
        screenRect: { x: number; y: number; width: number; height: number };
        renderScale: number;
      }> = [];

      const dates: Array<{
        id: string;
        pageNumber: number;
        text: string;
        fontSize: number;
        screenRect: { x: number; y: number; width: number; height: number };
        renderScale: number;
      }> = [];

      for (const item of placements) {
        if (item.kind === 'signature') {
          let imageIndex = imageMap.get(item.signature.dataUrl);
          if (imageIndex === undefined) {
            imageIndex = imageBytesList.length;
            imageMap.set(item.signature.dataUrl, imageIndex);
            imageBytesList.push(item.signature.bytes.slice().buffer);
          }
          signatures.push({
            id: item.id,
            pageNumber: item.pageNumber,
            imageIndex,
            screenRect: {
              x: item.x,
              y: item.y,
              width: item.width,
              height: item.height,
            },
            renderScale: item.renderScale,
          });
        } else {
          dates.push({
            id: item.id,
            pageNumber: item.pageNumber,
            text: item.text,
            fontSize: item.fontSize,
            screenRect: {
              x: item.x,
              y: item.y,
              width: item.width,
              height: item.height,
            },
            renderScale: item.renderScale,
          });
        }
      }

      const res = await runPdfJob({
        op: 'sign',
        file: pdfBuffer,
        images: imageBytesList,
        signatures,
        dates,
      });

      if (res.op !== 'sign') {
        throw new Error('Unexpected worker response.');
      }

      setResultBlob(new Blob([res.data], { type: 'application/pdf' }));
    } catch (err) {
      setError(
        await resolvePdfErrorMessage(err, file, 'Failed to save signed PDF.')
      );
    } finally {
      setProcessing(false);
    }
  };

  const currentPagePlacements = placements.filter((p) => p.pageNumber === currentPage);
  const downloadName = outputFilename(file?.name ?? 'document.pdf', 'signed', 'pdf');

  return (
    <div className="space-y-6">
      <SignatureCreator
        activeSignature={activeSignature}
        onSignatureChange={setActiveSignature}
      />

      <FileDropzone
        accept=".pdf,application/pdf"
        multiple={false}
        maxFiles={1}
        maxFileSizeMB={PDF_LARGE_WARNING_MB}
        currentCount={file ? 1 : 0}
        helpText="One PDF file at a time, max 200 MB."
        onFiles={handleFiles}
      />

      {file && pageCount > 0 && (
        <section aria-label="2. Place signature on PDF" className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900">
                  2. Place on PDF ({file.name})
                </h2>
                <p className="text-xs text-slate-600">
                  {formatBytes(file.size)} &middot; {pageCount}{' '}
                  {pageCount === 1 ? 'page' : 'pages'} &middot; {placements.length} placed
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!activeSignature}
                  onClick={handlePlaceSignature}
                  className="rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Place signature
                </button>
                <button
                  type="button"
                  onClick={handlePlaceDate}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Add date
                </button>
                <label htmlFor={dateSizeId} className="sr-only">
                  Date font size
                </label>
                <select
                  id={dateSizeId}
                  value={dateFontSize}
                  onChange={(e) => setDateFontSize(Number(e.target.value))}
                  aria-label="Date font size"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-700"
                >
                  {[8, 10, 12, 14, 16, 18, 20, 24].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPageCount(0);
                    setPlacements([]);
                    setResultBlob(null);
                    setError(null);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Remove PDF
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <label htmlFor={pageInputId} className="text-xs text-slate-600">
                  Page
                </label>
                <input
                  id={pageInputId}
                  type="number"
                  min={1}
                  max={pageCount}
                  value={pageJumpStr}
                  onChange={(e) => {
                    setPageJumpStr(e.target.value);
                    const n = Number(e.target.value);
                    if (Number.isInteger(n) && n >= 1 && n <= pageCount) {
                      setCurrentPage(n);
                    }
                  }}
                  className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-center text-xs text-slate-900"
                />
                <span className="text-xs text-slate-600">of {pageCount}</span>
                <button
                  type="button"
                  disabled={currentPage >= pageCount}
                  onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>

              {pageCount > 1 && (
                <button
                  type="button"
                  onClick={() => setShowThumbnails((v) => !v)}
                  className="hidden md:inline-flex rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {showThumbnails ? 'Hide page thumbnails' : 'Show page thumbnails'}
                </button>
              )}
            </div>
          </div>

          <div
            ref={stageContainerRef}
            className="w-full rounded-xl border border-slate-200 bg-slate-100 p-2 sm:p-4 flex justify-center overflow-hidden"
          >
            <div
              className="relative shadow-md bg-white select-none"
              style={
                stageSize.width > 0
                  ? { width: `${stageSize.width}px`, height: `${stageSize.height}px` }
                  : undefined
              }
            >
              <canvas ref={pageCanvasRef} className="block" />

              {currentPagePlacements.map((item) => {
                const ratio =
                  item.renderScale > 0 ? stageSize.scale / item.renderScale : 1;
                const left = item.x * ratio;
                const top = item.y * ratio;
                const width = item.width * ratio;
                const height = item.height * ratio;

                return (
                  <div
                    key={item.id}
                    style={{
                      left: `${left}px`,
                      top: `${top}px`,
                      width: `${width}px`,
                      height: `${height}px`,
                      touchAction: 'none',
                    }}
                    onPointerDown={(e) => startItemDrag(e, item, 'move')}
                    onPointerMove={moveItemDrag}
                    onPointerUp={endItemDrag}
                    onPointerCancel={endItemDrag}
                    className="absolute border-2 border-sky-600 bg-sky-50/15 cursor-move touch-none group"
                  >
                    {item.kind === 'signature' ? (
                      <img
                        src={item.signature.dataUrl}
                        alt="Placed signature"
                        draggable={false}
                        className="h-full w-full object-fill pointer-events-none select-none"
                      />
                    ) : (
                      <div
                        style={{
                          fontSize: `${Math.round(item.fontSize * stageSize.scale)}px`,
                        }}
                        className="h-full w-full flex items-end font-sans text-slate-900 leading-none pointer-events-none select-none whitespace-nowrap"
                      >
                        {item.text}
                      </div>
                    )}

                    <button
                      type="button"
                      aria-label={`Remove ${item.kind}`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => {
                        setPlacements((prev) => prev.filter((p) => p.id !== item.id));
                        setResultBlob(null);
                      }}
                      className="absolute -top-2.5 -right-2.5 h-5 w-5 rounded-full bg-red-600 text-white text-xs font-bold leading-none flex items-center justify-center shadow hover:bg-red-700"
                    >
                      &times;
                    </button>

                    {item.kind === 'signature' && (
                      <button
                        type="button"
                        aria-label="Resize signature"
                        style={{ touchAction: 'none' }}
                        onPointerDown={(e) => startItemDrag(e, item, 'resize')}
                        onPointerMove={moveItemDrag}
                        onPointerUp={endItemDrag}
                        onPointerCancel={endItemDrag}
                        className="absolute -bottom-2 -right-2 h-4 w-4 rounded-xs bg-sky-600 border border-white cursor-nwse-resize touch-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {pageCount > 1 && showThumbnails && (
            <div className="hidden md:block space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Click any thumbnail to jump to that page
              </p>
              <PdfThumbnailGrid
                file={file}
                selectable
                selectedPages={new Set([currentPage])}
                onTogglePage={(pageNum) => setCurrentPage(pageNum)}
              />
            </div>
          )}
        </section>
      )}

      {error && <PdfErrorAlert message={error} />}

      <div
        role="note"
        className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
      >
        This adds a visual signature (an image of your signature). It is not a
        certified digital signature such as DSC or Aadhaar eSign. Check whether
        the place you&apos;re submitting to accepts a visual signature.
      </div>

      {file && pageCount > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={processing || placements.length === 0}
            onClick={handleSaveSigned}
            className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            {processing ? 'Saving signed PDF...' : 'Save signed PDF'}
          </button>
          {placements.length === 0 && (
            <span className="text-xs text-slate-600">
              Create and place at least one signature or date above.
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
            <p className="text-sm font-semibold text-slate-900">Signed PDF ready</p>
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
    </div>
  );
}

export default withToolErrorBoundary(SignPdf);
