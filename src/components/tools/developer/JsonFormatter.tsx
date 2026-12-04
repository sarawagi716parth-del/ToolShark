import { useId, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  formatJsonText,
  type JsonIndentStyle,
  type JsonMode,
} from '../../../lib/developer/json-formatter';
import { checkSizeLimit, downloadText } from '../../../lib/shared/download';
import CopyButton from '../../ui/CopyButton';
import SegmentedToggle from '../../ui/SegmentedToggle';
import SelectField from '../../ui/SelectField';
import TextAreaField from '../../ui/TextAreaField';

const SAMPLE_JSON = '{"tool":"ToolShark","features":["private","offline"]}';

function JsonFormatter() {
  const fileInputId = useId();
  const [input, setInput] = useState(SAMPLE_JSON);
  const [mode, setMode] = useState<JsonMode>('format');
  const [indent, setIndent] = useState<JsonIndentStyle>('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const sizeError = useMemo(() => checkSizeLimit(input), [input]);

  const formatted = useMemo(() => {
    if (sizeError) {
      return { empty: false, output: '', error: null, depthNotice: null };
    }
    return formatJsonText(input, { mode, indent, sortKeys });
  }, [input, mode, indent, sortKeys, sizeError]);

  const errorMessage = sizeError ?? fileError ?? formatted.error?.message ?? null;

  const offendingLineText = useMemo(() => {
    if (!formatted.error) return null;
    const lines = input.split(/\r?\n/);
    const idx = formatted.error.line - 1;
    if (idx < 0 || idx >= lines.length) return null;
    return lines[idx];
  }, [formatted.error, input]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const tooBig = checkSizeLimit(file.size);
    if (tooBig) {
      setFileError(tooBig);
      return;
    }
    setFileError(null);
    const text = await file.text();
    setInput(text);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <SegmentedToggle<JsonMode>
            label="Mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'format', label: 'Format' },
              { value: 'minify', label: 'Minify' },
            ]}
          />

          {mode === 'format' && (
            <SelectField
              label="Indent"
              value={indent}
              onChange={(val) => setIndent(val as JsonIndentStyle)}
              options={[
                { value: '2', label: '2 spaces' },
                { value: '4', label: '4 spaces' },
                { value: 'tab', label: 'Tab' },
              ]}
            />
          )}

          <div className="flex flex-wrap items-center gap-4 py-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sortKeys}
                onChange={(e) => setSortKeys(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Sort keys A to Z</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div>
            <label
              htmlFor={fileInputId}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer focus-within:outline-2 focus-within:outline-sky-600"
            >
              <span>Upload JSON file</span>
              <input
                id={fileInputId}
                type="file"
                accept=".json,.txt,application/json,text/plain"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
            <span className="ml-2 text-xs text-slate-500">Max 10 MB</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setInput('');
              setFileError(null);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-2">
          <TextAreaField
            label="JSON input"
            value={input}
            onChange={(val) => {
              setInput(val);
              setFileError(null);
            }}
            rows={14}
            placeholder='Paste JSON here, e.g. {"hello":"world"}'
            error={errorMessage}
          />
          {formatted.depthNotice && (
            <p
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
            >
              {formatted.depthNotice}
            </p>
          )}
          {formatted.error && offendingLineText !== null && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-mono text-red-900 overflow-x-auto">
              <div className="font-sans font-semibold text-red-700 mb-1">
                Line {formatted.error.line}:
              </div>
              <div className="bg-red-100 px-2 py-1 rounded whitespace-pre">
                {offendingLineText || ' '}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {formatted.empty ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
              Paste JSON on the left or upload a <code>.json</code> file (up to 10 MB) to format, minify, or validate it locally. Large integers and duplicate keys stay untouched.
            </div>
          ) : (
            <>
              <TextAreaField
                label="Formatted output"
                value={formatted.output}
                onChange={() => {}}
                rows={14}
                readOnly
                placeholder="Valid JSON output will appear here"
              />
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton
                  text={formatted.output}
                  label="JSON output"
                  buttonText="Copy JSON"
                  disabled={!formatted.output}
                />
                <button
                  type="button"
                  disabled={!formatted.output}
                  onClick={() =>
                    downloadText(
                      formatted.output,
                      mode === 'minify' ? 'toolshark-minified.json' : 'toolshark-formatted.json',
                      'application/json'
                    )
                  }
                  className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Download JSON
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default withToolErrorBoundary(JsonFormatter);
