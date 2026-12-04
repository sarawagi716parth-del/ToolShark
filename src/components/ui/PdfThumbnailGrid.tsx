import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  openPdfJsDocument,
  type PdfJsDocument,
  renderPdfJsPage,
} from '../../lib/pdf/pdfjs';

export interface PdfLoadedInfo {
  pageCount: number;
}

export interface PdfThumbnailGridProps {
  file: File | null;
  selectedPages?: ReadonlySet<number>;
  pageRotations?: Readonly<Record<number, number>>;
  selectable?: boolean;
  onTogglePage?: (pageNumber: number) => void;
  onLoaded?: (info: PdfLoadedInfo) => void;
  onError?: (message: string) => void;
  renderActions?: (pageNumber: number) => ReactNode;
}

const TARGET_THUMB_WIDTH = 160;

export default function PdfThumbnailGrid({
  file,
  selectedPages,
  pageRotations,
  selectable = false,
  onTogglePage,
  onLoaded,
  onError,
  renderActions,
}: PdfThumbnailGridProps) {
  const [pageCount, setPageCount] = useState(0);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});

  const docRef = useRef<PdfJsDocument | null>(null);
  const thumbsRef = useRef<Record<number, string>>({});
  const visibleSetRef = useRef<Set<number>>(new Set());
  const queuedSetRef = useRef<Set<number>>(new Set());
  const renderLoopActiveRef = useRef(false);
  const cardRefs = useRef<Map<number, HTMLLIElement>>(new Map());
  const cancelledRef = useRef(false);

  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const revokeAllThumbs = () => {
    for (const url of Object.values(thumbsRef.current)) {
      URL.revokeObjectURL(url);
    }
    thumbsRef.current = {};
    setThumbs({});
  };

  const pumpRenderQueue = async () => {
    if (renderLoopActiveRef.current) return;
    renderLoopActiveRef.current = true;
    const canvas = document.createElement('canvas');

    try {
      while (!cancelledRef.current) {
        const doc = docRef.current;
        if (!doc) break;

        // Prioritize pages currently visible in viewport
        let nextPage: number | null = null;
        const visibleCandidates = Array.from(visibleSetRef.current).sort((a, b) => a - b);
        for (const pageNum of visibleCandidates) {
          if (!thumbsRef.current[pageNum]) {
            nextPage = pageNum;
            queuedSetRef.current.delete(pageNum);
            break;
          }
        }

        if (nextPage === null) {
          break;
        }

        try {
          const page = await doc.getPage(nextPage);
          if (cancelledRef.current) {
            page.cleanup();
            break;
          }

          const baseViewport = page.getViewport({ scale: 1 });
          const scale =
            baseViewport.width > 0 ? TARGET_THUMB_WIDTH / baseViewport.width : 0.3;

          await renderPdfJsPage(page, canvas, scale);
          page.cleanup();

          const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82);
          });

          // Free canvas pixel storage immediately after snapshot
          canvas.width = 0;
          canvas.height = 0;

          if (cancelledRef.current) break;

          if (blob) {
            const url = URL.createObjectURL(blob);
            thumbsRef.current = { ...thumbsRef.current, [nextPage]: url };
            setThumbs((prev) => ({ ...prev, [nextPage!]: url }));
          }
        } catch {
          // Leave placeholder visible if an individual page thumbnail fails
          visibleSetRef.current.delete(nextPage);
        }
      }
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      renderLoopActiveRef.current = false;
    }
  };

  useEffect(() => {
    cancelledRef.current = false;
    visibleSetRef.current.clear();
    queuedSetRef.current.clear();
    revokeAllThumbs();
    setPageCount(0);

    if (docRef.current) {
      void docRef.current.loadingTask.destroy();
      docRef.current = null;
    }

    if (!file) {
      setLoadingDoc(false);
      return;
    }

    let active = true;
    setLoadingDoc(true);

    (async () => {
      try {
        const buffer = await file.arrayBuffer();
        if (!active) return;

        const doc = await openPdfJsDocument(buffer);
        if (!active) {
          void doc.loadingTask.destroy();
          return;
        }

        docRef.current = doc;
        const count = doc.numPages;

        setPageCount(count);
        setLoadingDoc(false);
        onLoadedRef.current?.({ pageCount: count });
      } catch (err) {
        if (!active) return;
        setLoadingDoc(false);
        onErrorRef.current?.(
          err instanceof Error ? err.message : "This file doesn't look like a valid PDF."
        );
      }
    })();

    return () => {
      active = false;
      cancelledRef.current = true;
      visibleSetRef.current.clear();
      queuedSetRef.current.clear();
      revokeAllThumbs();
      if (docRef.current) {
        void docRef.current.loadingTask.destroy();
        docRef.current = null;
      }
    };
  }, [file]);

  useEffect(() => {
    if (pageCount === 0 || !docRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let added = false;
        for (const entry of entries) {
          const pageAttr = entry.target.getAttribute('data-page');
          const pageNum = pageAttr ? Number(pageAttr) : 0;
          if (!pageNum) continue;
          if (entry.isIntersecting) {
            visibleSetRef.current.add(pageNum);
            if (!thumbsRef.current[pageNum]) {
              queuedSetRef.current.add(pageNum);
              added = true;
            }
          } else {
            visibleSetRef.current.delete(pageNum);
          }
        }
        if (added) {
          void pumpRenderQueue();
        }
      },
      { rootMargin: '250px' }
    );

    for (const el of cardRefs.current.values()) {
      observer.observe(el);
    }

    return () => {
      observer.disconnect();
    };
  }, [pageCount]);

  if (!file) {
    return null;
  }

  if (loadingDoc) {
    return (
      <div
        role="status"
        className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600"
      >
        Loading PDF pages...
      </div>
    );
  }

  if (pageCount === 0) {
    return null;
  }

  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  return (
    <ul
      aria-label="PDF page thumbnails"
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
    >
      {pages.map((pageNum) => {
        const selected = Boolean(selectedPages?.has(pageNum));
        const deltaRotation = pageRotations?.[pageNum] ?? 0;
        const thumbUrl = thumbs[pageNum];

        return (
          <li
            key={pageNum}
            data-page={pageNum}
            ref={(el) => {
              if (el) {
                cardRefs.current.set(pageNum, el);
              } else {
                cardRefs.current.delete(pageNum);
              }
            }}
            className={`rounded-xl border p-2.5 transition-colors flex flex-col gap-2 ${
              selected
                ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                : 'border-slate-200 bg-white'
            }`}
          >
            {selectable ? (
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`Page ${pageNum}${selected ? ', selected' : ''}`}
                onClick={() => onTogglePage?.(pageNum)}
                className="group w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 rounded-lg"
              >
                <ThumbnailFrame
                  pageNum={pageNum}
                  thumbUrl={thumbUrl}
                  rotation={deltaRotation}
                  selected={selected}
                />
              </button>
            ) : (
              <ThumbnailFrame
                pageNum={pageNum}
                thumbUrl={thumbUrl}
                rotation={deltaRotation}
                selected={false}
              />
            )}

            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-slate-700">
                Page {pageNum}
                {deltaRotation !== 0 && (
                  <span className="ml-1 text-sky-700">({deltaRotation}&deg;)</span>
                )}
              </span>
              {selected && (
                <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  Selected
                </span>
              )}
            </div>

            {renderActions && <div className="pt-0.5">{renderActions(pageNum)}</div>}
          </li>
        );
      })}
    </ul>
  );
}

function ThumbnailFrame({
  pageNum,
  thumbUrl,
  rotation,
}: {
  pageNum: number;
  thumbUrl?: string;
  rotation: number;
  selected: boolean;
}) {
  return (
    <div className="h-40 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center">
      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt={`Page ${pageNum}`}
          style={rotation !== 0 ? { transform: `rotate(${rotation}deg)` } : undefined}
          className="max-h-[82%] max-w-[82%] object-contain shadow-xs transition-transform duration-150"
        />
      ) : (
        <span className="text-xs text-slate-400">Page {pageNum}</span>
      )}
    </div>
  );
}
