import { useEffect, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  computeTextDiff,
  type DiffGranularity,
} from '../../../lib/developer/text-diff-checker';
import { checkSizeLimit, downloadText } from '../../../lib/shared/download';
import CopyButton from '../../ui/CopyButton';
import SegmentedToggle from '../../ui/SegmentedToggle';
import TextAreaField from '../../ui/TextAreaField';

type DiffView = 'side-by-side' | 'inline';

function TextDiffChecker() {
  const [original, setOriginal] = useState('a\nb\nc');
  const [changed, setChanged] = useState('a\nB\nc');
  const [granularity, setGranularity] = useState<DiffGranularity>('lines');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [view, setView] = useState<DiffView>('side-by-side');

  useEffect(() => {
    if (window.innerWidth < 768) {
      setView('inline');
    }
  }, []);

  const origSizeError = useMemo(() => checkSizeLimit(original), [original]);
  const changedSizeError = useMemo(() => checkSizeLimit(changed), [changed]);

  const diffResult = useMemo(() => {
    if (origSizeError || changedSizeError) {
      return null;
    }
    return computeTextDiff(original, changed, {
      granularity,
      ignoreWhitespace,
      ignoreCase,
      timeoutMs: 5000,
    });
  }, [original, changed, granularity, ignoreWhitespace, ignoreCase, origSizeError, changedSizeError]);

  const downloadableDiff = useMemo(() => {
    if (!diffResult || diffResult.timedOut) return '';
    if (diffResult.identical) return 'No differences\n';
    return diffResult.changes
      .map((part) => {
        const prefix = part.added ? '+ ' : part.removed ? '- ' : '  ';
        return `${prefix}${part.value}`;
      })
      .join('');
  }, [diffResult]);

  const unitLabel =
    granularity === 'lines'
      ? 'lines'
      : granularity === 'words'
        ? 'words'
        : 'characters';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <SegmentedToggle<DiffGranularity>
            label="Compare by"
            value={granularity}
            onChange={setGranularity}
            options={[
              { value: 'lines', label: 'Lines' },
              { value: 'words', label: 'Words' },
              { value: 'chars', label: 'Characters' },
            ]}
          />

          <SegmentedToggle<DiffView>
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: 'side-by-side', label: 'Side by side' },
              { value: 'inline', label: 'Inline' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={ignoreWhitespace}
              onChange={(e) => setIgnoreWhitespace(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            <span>Ignore whitespace</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={ignoreCase}
              onChange={(e) => setIgnoreCase(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            <span>Ignore case</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TextAreaField
          label="Original"
          value={original}
          onChange={setOriginal}
          rows={8}
          error={origSizeError}
        />
        <TextAreaField
          label="Changed"
          value={changed}
          onChange={setChanged}
          rows={8}
          error={changedSizeError}
        />
      </div>

      {diffResult && (
        <section aria-label="Diff summary" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
            {diffResult.timedOut ? (
              <p role="alert" className="text-sm font-medium text-amber-800">
                These texts are too large or too different to compare in the browser.
              </p>
            ) : diffResult.identical ? (
              <p className="text-sm font-semibold text-emerald-700">
                No differences
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-emerald-800">
                  {diffResult.addedCount} added ({unitLabel})
                </span>
                <span className="rounded-md bg-red-50 border border-red-200 px-2.5 py-0.5 text-red-800">
                  {diffResult.removedCount} removed ({unitLabel})
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                text={downloadableDiff}
                label="diff output"
                buttonText="Copy diff"
                disabled={!downloadableDiff}
              />
              <button
                type="button"
                disabled={!downloadableDiff}
                onClick={() => downloadText(downloadableDiff, 'toolshark-diff.txt')}
                className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
              >
                Download diff
              </button>
            </div>
          </div>

          {!diffResult.timedOut && !diffResult.identical && (
            view === 'side-by-side' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs overflow-x-auto">
                <div className="border-r border-slate-100 pr-2 whitespace-pre-wrap break-words">
                  {diffResult.changes.map((part, idx) =>
                    part.added ? null : (
                      <span
                        key={idx}
                        className={
                          part.removed
                            ? 'bg-red-100 text-red-900 rounded-xs'
                            : 'text-slate-700'
                        }
                      >
                        {part.value}
                      </span>
                    )
                  )}
                </div>
                <div className="pl-2 whitespace-pre-wrap break-words">
                  {diffResult.changes.map((part, idx) =>
                    part.removed ? null : (
                      <span
                        key={idx}
                        className={
                          part.added
                            ? 'bg-emerald-100 text-emerald-900 rounded-xs'
                            : 'text-slate-700'
                        }
                      >
                        {part.value}
                      </span>
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto">
                {diffResult.changes.map((part, idx) => (
                  <span
                    key={idx}
                    className={
                      part.added
                        ? 'bg-emerald-100 text-emerald-900'
                        : part.removed
                          ? 'bg-red-100 text-red-900 line-through'
                          : 'text-slate-700'
                    }
                  >
                    {part.value}
                  </span>
                ))}
              </div>
            )
          )}
        </section>
      )}
    </div>
  );
}

export default withToolErrorBoundary(TextDiffChecker);
