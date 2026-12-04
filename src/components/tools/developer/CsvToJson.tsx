import { useId, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  csvToJson,
  jsonToCsv,
  type CsvDelimiterOption,
} from '../../../lib/developer/csv-to-json';
import { checkSizeLimit, downloadText } from '../../../lib/shared/download';
import CopyButton from '../../ui/CopyButton';
import SegmentedToggle from '../../ui/SegmentedToggle';
import SelectField from '../../ui/SelectField';
import TextAreaField from '../../ui/TextAreaField';

type Direction = 'csv-to-json' | 'json-to-csv';

function CsvToJson() {
  const fileInputId = useId();
  const [direction, setDirection] = useState<Direction>('csv-to-json');
  const [input, setInput] = useState('name,age\nAsha,30\nRavi,25');
  const [firstRowIsHeader, setFirstRowIsHeader] = useState(true);
  const [delimiter, setDelimiter] = useState<CsvDelimiterOption>('auto');
  const [convertTypes, setConvertTypes] = useState(true);
  const [protectFormulas, setProtectFormulas] = useState(true);
  const [addBom, setAddBom] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const sizeError = useMemo(() => checkSizeLimit(input), [input]);

  const conversion = useMemo(() => {
    if (sizeError) {
      return { output: '', count: 0, error: null };
    }
    try {
      if (direction === 'csv-to-json') {
        const res = csvToJson(input, {
          firstRowIsHeader,
          delimiter,
          convertTypes,
        });
        return { output: res.json, count: res.rowCount, error: null };
      }
      const res = jsonToCsv(input, { protectFormulas, addBom });
      return { output: res.csv, count: res.rowCount, error: null };
    } catch (err) {
      return {
        output: '',
        count: 0,
        error: err instanceof Error ? err.message : 'Conversion failed.',
      };
    }
  }, [
    input,
    direction,
    firstRowIsHeader,
    delimiter,
    convertTypes,
    protectFormulas,
    addBom,
    sizeError,
  ]);

  const errorMessage = sizeError ?? fileError ?? conversion.error;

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

  const handleDirectionChange = (next: Direction) => {
    if (next === direction) return;
    setDirection(next);
    setFileError(null);
    if (next === 'json-to-csv' && input === 'name,age\nAsha,30\nRavi,25') {
      setInput('[{"name":"Asha","age":30},{"name":"Ravi","age":25}]');
    } else if (
      next === 'csv-to-json' &&
      input === '[{"name":"Asha","age":30},{"name":"Ravi","age":25}]'
    ) {
      setInput('name,age\nAsha,30\nRavi,25');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <SegmentedToggle<Direction>
            label="Conversion mode"
            value={direction}
            onChange={handleDirectionChange}
            options={[
              { value: 'csv-to-json', label: 'CSV to JSON' },
              { value: 'json-to-csv', label: 'JSON to CSV' },
            ]}
          />

          {direction === 'csv-to-json' && (
            <SelectField
              label="Delimiter"
              value={delimiter}
              onChange={(v) => setDelimiter(v as CsvDelimiterOption)}
              options={[
                { value: 'auto', label: 'Auto detect' },
                { value: ',', label: 'Comma (,)' },
                { value: ';', label: 'Semicolon (;)' },
                { value: '\t', label: 'Tab' },
                { value: '|', label: 'Pipe (|)' },
              ]}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {direction === 'csv-to-json' ? (
            <>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={firstRowIsHeader}
                  onChange={(e) => setFirstRowIsHeader(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                <span>First row is header</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={convertTypes}
                  onChange={(e) => setConvertTypes(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                <span>Convert numbers and true/false</span>
              </label>
            </>
          ) : (
            <>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={protectFormulas}
                  onChange={(e) => setProtectFormulas(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                <span>Protect against spreadsheet formulas</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addBom}
                  onChange={(e) => setAddBom(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                <span>Add BOM for Excel</span>
              </label>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div>
            <label
              htmlFor={fileInputId}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer focus-within:outline-2 focus-within:outline-sky-600"
            >
              <span>Upload CSV or JSON file</span>
              <input
                id={fileInputId}
                type="file"
                accept=".csv,.tsv,.txt,.json,text/csv,text/plain,application/json"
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
        <TextAreaField
          label={direction === 'csv-to-json' ? 'CSV input' : 'JSON input'}
          value={input}
          onChange={(val) => {
            setInput(val);
            setFileError(null);
          }}
          rows={12}
          error={errorMessage}
        />

        <div className="space-y-3">
          <TextAreaField
            label={direction === 'csv-to-json' ? 'JSON output' : 'CSV output'}
            value={conversion.output}
            onChange={() => {}}
            rows={12}
            readOnly
            helpText={
              conversion.count > 0
                ? `${conversion.count} ${conversion.count === 1 ? 'row' : 'rows'}`
                : undefined
            }
          />
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton
              text={conversion.output}
              label="converted output"
              buttonText="Copy output"
              disabled={!conversion.output}
            />
            <button
              type="button"
              disabled={!conversion.output}
              onClick={() =>
                direction === 'csv-to-json'
                  ? downloadText(
                      conversion.output,
                      'toolshark-converted.json',
                      'application/json'
                    )
                  : downloadText(
                      conversion.output,
                      'toolshark-converted.csv',
                      'text/csv;charset=utf-8'
                    )
              }
              className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {direction === 'csv-to-json' ? 'Download JSON' : 'Download CSV'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default withToolErrorBoundary(CsvToJson);
