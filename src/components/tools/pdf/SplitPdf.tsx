import { useId, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  PDF_LARGE_WARNING_MB,
  validatePdfFileSizes,
} from '../../../lib/pdf/loadPdf';
import {
  formatPageSelection,
  parsePageRanges,
  parseRangeGroups,
} from '../../../lib/pdf/pageRanges';
import { resolvePdfErrorMessage } from '../../../lib/pdf/pdfLockMessage';
import { runPdfJob } from '../../../lib/pdf/pdfWorkerClient';
import {
  buildEveryNGroups,
  buildSinglePageGroups,
  formatExtractFilename,
} from '../../../lib/pdf/split';
import {
  formatBytes,
  makeZip,
  outputFilename,
  triggerBlobDownload,
} from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import NumberField from '../../ui/NumberField';
import PdfErrorAlert from '../../ui/PdfErrorAlert';
import PdfThumbnailGrid from '../../ui/PdfThumbnailGrid';
import SelectField from '../../ui/SelectField';

type SplitMode = 'extract' | 'ranges' | 'everyN' | 'single';

interface SplitOutputFile {
  filename: string;
  blob: Blob;
  pageCount: number;
}

function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<SplitMode>('extract');

  const [extractInput, setExtractInput] = useState('1');
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set([1]));
  const [groupsInput, setGroupsInput] = useState('1-2, 3-');
  const [everyNStr, setEveryNStr] = useState('2');
  const [everyNParsed, setEveryNParsed] = useState<number | null>(2);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<SplitOutputFile[]>([]);
  const [zipping, setZipping] = useState(false);

  const extractFieldId = useId();
  const groupsFieldId = useId();

  const handleFiles = (incoming: File[]) => {
    const picked = incoming[0];
    if (!picked) return;
    setError(null);
    setOutputs([]);
    setPageCount(0);

    const sizeError = validatePdfFileSizes([picked]);
    if (sizeError) {
      setFile(null);
      setError(sizeError);
      return;
    }

    setFile(picked);
  };

  const handleLoaded = ({ pageCount: count }: { pageCount: number }) => {
    setPageCount(count);
    setError(null);
    setOutputs([]);
    setExtractInput('1');
    setSelectedPages(new Set([1]));
    setGroupsInput(count >= 4 ? `1-2, 3-${count}` : count >= 2 ? `1, 2-${count}` : '1');
  };

  const handleExtractInputChange = (value: string) => {
    setExtractInput(value);
    setOutputs([]);
    if (pageCount === 0) return;
    const parsed = parsePageRanges(value, pageCount);
    if ('pages' in parsed) {
      setSelectedPages(new Set(parsed.pages));
    }
  };

  const handleToggleThumbnail = (pageNumber: number) => {
    if (mode !== 'extract') return;
    setOutputs([]);
    const next = new Set(selectedPages);
    if (next.has(pageNumber)) {
      next.delete(pageNumber);
    } else {
      next.add(pageNumber);
    }
    setSelectedPages(next);
    setExtractInput(formatPageSelection(Array.from(next)));
  };

  const getValidationError = (): string | null => {
    if (!file || pageCount === 0) return null;
    if (mode === 'extract') {
      const parsed = parsePageRanges(extractInput, pageCount);
      return 'error' in parsed ? parsed.error : null;
    }
    if (mode === 'ranges') {
      const parsed = parseRangeGroups(groupsInput, pageCount);
      return Array.isArray(parsed) ? null : parsed.error;
    }
    if (mode === 'everyN') {
      if (
        everyNParsed === null ||
        !Number.isInteger(everyNParsed) ||
        everyNParsed < 1
      ) {
        return 'Enter a whole number of pages (at least 1).';
      }
      return null;
    }
    return null;
  };

  const liveError = getValidationError();

  const handleSplit = async () => {
    if (!file || pageCount === 0) return;
    if (liveError) {
      setError(liveError);
      return;
    }

    setError(null);
    setOutputs([]);
    setProcessing(true);

    try {
      const buffer = await file.arrayBuffer();

      if (mode === 'extract') {
        const parsed = parsePageRanges(extractInput, pageCount);
        if ('error' in parsed) {
          throw new Error(parsed.error);
        }
        const res = await runPdfJob({
          op: 'extract',
          file: buffer,
          pages: parsed.pages,
        });
        if (res.op !== 'extract') throw new Error('Unexpected worker response.');

        const outName = formatExtractFilename(file.name, extractInput);
        setOutputs([
          {
            filename: outName,
            blob: new Blob([res.data], { type: 'application/pdf' }),
            pageCount: parsed.pages.length,
          },
        ]);
        return;
      }

      let groups: number[][];
      if (mode === 'ranges') {
        const parsed = parseRangeGroups(groupsInput, pageCount);
        if (!Array.isArray(parsed)) throw new Error(parsed.error);
        groups = parsed;
      } else if (mode === 'everyN') {
        groups = buildEveryNGroups(pageCount, everyNParsed ?? 1);
      } else {
        groups = buildSinglePageGroups(pageCount);
      }

      const res = await runPdfJob({
        op: 'splitGroups',
        file: buffer,
        groups,
      });
      if (res.op !== 'splitGroups') throw new Error('Unexpected worker response.');

      const pad = Math.max(2, String(res.files.length).length);
      const nextOutputs: SplitOutputFile[] = res.files.map((data, idx) => {
        const suffix =
          mode === 'single'
            ? `page-${String(idx + 1).padStart(pad, '0')}`
            : `part-${String(idx + 1).padStart(pad, '0')}`;
        return {
          filename: outputFilename(file.name, suffix, 'pdf'),
          blob: new Blob([data], { type: 'application/pdf' }),
          pageCount: groups[idx]?.length ?? 1,
        };
      });
      setOutputs(nextOutputs);
    } catch (err) {
      setError(await resolvePdfErrorMessage(err, file, 'Failed to split PDF.'));
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadAll = async () => {
    if (outputs.length === 0) return;
    if (outputs.length === 1) {
      triggerBlobDownload(outputs[0].blob, outputs[0].filename);
      return;
    }
    setZipping(true);
    setError(null);
    try {
      const zipBlob = await makeZip(
        outputs.map((item) => ({ name: item.filename, data: item.blob }))
      );
      triggerBlobDownload(
        zipBlob,
        outputFilename(file?.name ?? 'document.pdf', 'split', 'zip')
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ZIP archive.');
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectField
            label="Split mode"
            value={mode}
            onChange={(val) => {
              setMode(val as SplitMode);
              setOutputs([]);
              setError(null);
            }}
            options={[
              { value: 'extract', label: 'Extract selected pages into one PDF' },
              { value: 'ranges', label: 'Split by ranges into separate files' },
              { value: 'everyN', label: 'Split every N pages' },
              { value: 'single', label: 'Every page as its own file' },
            ]}
          />

          {mode === 'extract' && (
            <div>
              <label
                htmlFor={extractFieldId}
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Pages to extract
              </label>
              <input
                id={extractFieldId}
                type="text"
                value={extractInput}
                onChange={(e) => handleExtractInputChange(e.target.value)}
                placeholder="e.g. 1-3, 5, 8-"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-xs focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                Type ranges or click page thumbnails below to toggle selection.
              </p>
            </div>
          )}

          {mode === 'ranges' && (
            <div>
              <label
                htmlFor={groupsFieldId}
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Comma-separated file ranges
              </label>
              <input
                id={groupsFieldId}
                type="text"
                value={groupsInput}
                onChange={(e) => {
                  setGroupsInput(e.target.value);
                  setOutputs([]);
                }}
                placeholder="e.g. 1-3, 4-6, 7-"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-xs focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                Each comma-separated item becomes its own PDF file.
              </p>
            </div>
          )}

          {mode === 'everyN' && (
            <NumberField
              label="Pages per output file"
              value={everyNStr}
              onChange={(raw, parsed) => {
                setEveryNStr(raw);
                setEveryNParsed(parsed);
                setOutputs([]);
              }}
              error={
                everyNParsed === null || !Number.isInteger(everyNParsed) || everyNParsed < 1
                  ? 'Enter a whole number of at least 1'
                  : null
              }
            />
          )}
        </div>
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
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={processing || pageCount === 0 || Boolean(liveError)}
              onClick={handleSplit}
              className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {processing ? 'Splitting PDF...' : 'Split PDF'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPageCount(0);
                setOutputs([]);
                setError(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Remove PDF
            </button>
          </div>
        </div>
      )}

      {(liveError || error) && (
        <PdfErrorAlert message={(error ?? liveError)!} />
      )}

      {outputs.length > 0 && (
        <section
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">
              {outputs.length} {outputs.length === 1 ? 'PDF file' : 'PDF files'} ready
            </p>
            <button
              type="button"
              disabled={zipping}
              onClick={handleDownloadAll}
              className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {zipping
                ? 'Creating ZIP...'
                : outputs.length === 1
                  ? `Download ${outputs[0].filename}`
                  : `Download all (${outputs.length} ZIP)`}
            </button>
          </div>

          <ul className="divide-y divide-emerald-200/70 rounded-lg border border-emerald-200 bg-white">
            {outputs.map((item) => (
              <li
                key={item.filename}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{item.filename}</p>
                  <p className="text-slate-600">
                    {formatBytes(item.blob.size)} &middot; {item.pageCount}{' '}
                    {item.pageCount === 1 ? 'page' : 'pages'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(item.blob, item.filename)}
                  className="rounded-md border border-sky-600 bg-white px-2.5 py-1 font-medium text-sky-700 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Download
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <PdfThumbnailGrid
        file={file}
        selectable={mode === 'extract'}
        selectedPages={mode === 'extract' ? selectedPages : undefined}
        onTogglePage={handleToggleThumbnail}
        onLoaded={handleLoaded}
        onError={(msg) => {
          setFile(null);
          setPageCount(0);
          setError(msg);
        }}
      />
    </div>
  );
}

export default withToolErrorBoundary(SplitPdf);
