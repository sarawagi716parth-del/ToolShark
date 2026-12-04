import { useEffect, useRef, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import type {
  PdfMarginPreset,
  PdfOrientationMode,
  PdfPageSizePreset,
} from '../../../lib/pdf/imagesToPdf';
import { PDF_LARGE_WARNING_MB, validatePdfFileSizes } from '../../../lib/pdf/loadPdf';
import { runPdfJob } from '../../../lib/pdf/pdfWorkerClient';
import { preparePdfImage } from '../../../lib/pdf/preparePdfImage';
import { formatBytes, triggerBlobDownload } from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import SegmentedToggle from '../../ui/SegmentedToggle';
import SelectField from '../../ui/SelectField';
import SortableFileList, { type SortableFileEntry } from '../../ui/SortableFileList';

const MAX_IMAGES = 100;

function JpgToPdf() {
  const [items, setItems] = useState<SortableFileEntry[]>([]);
  const itemsRef = useRef<SortableFileEntry[]>([]);
  itemsRef.current = items;

  const [pageSize, setPageSize] = useState<PdfPageSizePreset>('a4');
  const [orientation, setOrientation] = useState<PdfOrientationMode>('auto');
  const [margin, setMargin] = useState<PdfMarginPreset>('small');

  const [statusText, setStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const counterRef = useRef(0);

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const handleFiles = (incoming: File[]) => {
    setError(null);
    setResultBlob(null);

    const existingTotal = items.reduce((sum, item) => sum + item.file.size, 0);
    const sizeError = validatePdfFileSizes(incoming, existingTotal);
    if (sizeError) {
      setError(sizeError);
      return;
    }

    const added: SortableFileEntry[] = incoming.map((file) => {
      counterRef.current += 1;
      return {
        id: `img2pdf-${Date.now()}-${counterRef.current}`,
        file,
        previewUrl: URL.createObjectURL(file),
      };
    });
    setItems((prev) => [...prev, ...added]);
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    setResultBlob(null);
    setError(null);
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (moved) next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleRemove = (id: string) => {
    setResultBlob(null);
    setError(null);
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleClearAll = () => {
    for (const item of itemsRef.current) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
    setItems([]);
    setError(null);
    setResultBlob(null);
    setStatusText(null);
  };

  const handleBuildPdf = async () => {
    if (items.length === 0) {
      setError('Add at least 1 image first.');
      return;
    }
    setError(null);
    setResultBlob(null);
    setProcessing(true);

    try {
      const prepared = [];
      for (let i = 0; i < items.length; i += 1) {
        setStatusText(`Preparing image ${i + 1} of ${items.length}...`);
        prepared.push(await preparePdfImage(items[i].file));
      }

      setStatusText('Building PDF...');
      const res = await runPdfJob({
        op: 'imagesToPdf',
        images: prepared,
        options: { pageSize, orientation, margin },
      });
      if (res.op !== 'imagesToPdf') {
        throw new Error('Unexpected worker response.');
      }
      setResultBlob(new Blob([res.data], { type: 'application/pdf' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create PDF.');
    } finally {
      setProcessing(false);
      setStatusText(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SelectField
            label="Page size"
            value={pageSize}
            onChange={(val) => {
              setPageSize(val as PdfPageSizePreset);
              setResultBlob(null);
            }}
            options={[
              { value: 'a4', label: 'A4 (595 x 842 pt)' },
              { value: 'letter', label: 'Letter (612 x 792 pt)' },
              { value: 'fit', label: 'Same as image' },
            ]}
          />

          <SegmentedToggle<PdfOrientationMode>
            label="Orientation"
            value={orientation}
            onChange={(val) => {
              setOrientation(val);
              setResultBlob(null);
            }}
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'portrait', label: 'Portrait' },
              { value: 'landscape', label: 'Landscape' },
            ]}
          />

          <SegmentedToggle<PdfMarginPreset>
            label="Margins"
            value={margin}
            onChange={(val) => {
              setMargin(val);
              setResultBlob(null);
            }}
            options={[
              { value: 'none', label: 'None' },
              { value: 'small', label: 'Small (20 pt)' },
              { value: 'large', label: 'Large (40 pt)' },
            ]}
          />
        </div>
        {pageSize === 'fit' && (
          <p className="text-xs text-slate-600">
            Same as image sets each page size directly from the image dimensions.
          </p>
        )}
      </div>

      <FileDropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        maxFiles={MAX_IMAGES}
        maxFileSizeMB={PDF_LARGE_WARNING_MB}
        currentCount={items.length}
        helpText="JPG, PNG, and WebP images. Up to 100 files, max 200 MB per file (500 MB total)."
        onFiles={handleFiles}
      />

      <SortableFileList
        items={items}
        itemLabel="image"
        onReorder={handleReorder}
        onRemove={handleRemove}
        onClearAll={handleClearAll}
      />

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={processing}
            onClick={handleBuildPdf}
            className="rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            {processing ? statusText ?? 'Creating PDF...' : 'Create PDF'}
          </button>
        </div>
      )}

      {resultBlob && (
        <section
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-slate-900">PDF ready</p>
            <p className="text-xs text-slate-700">
              toolshark-images.pdf &middot; {formatBytes(resultBlob.size)} &middot;{' '}
              {items.length} {items.length === 1 ? 'page' : 'pages'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerBlobDownload(resultBlob, 'toolshark-images.pdf')}
            className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 self-start sm:self-center"
          >
            Download toolshark-images.pdf
          </button>
        </section>
      )}
    </div>
  );
}

export default withToolErrorBoundary(JpgToPdf);
