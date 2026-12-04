import { useId, useMemo, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  buildDataUrl,
  decodeBase64ToBytes,
  decodeBase64ToText,
  detectBinaryFileType,
  encodeBytesToBase64,
  encodeTextToBase64,
} from '../../../lib/developer/base64-encoder-decoder';
import { checkSizeLimit, downloadBytes, downloadText } from '../../../lib/shared/download';
import { formatBytes } from '../../../lib/shared/files';
import CopyButton from '../../ui/CopyButton';
import SegmentedToggle from '../../ui/SegmentedToggle';
import TextAreaField from '../../ui/TextAreaField';

type Base64Mode = 'text' | 'file';
type Base64Action = 'encode' | 'decode';

function Base64EncoderDecoder() {
  const fileInputId = useId();
  const [mode, setMode] = useState<Base64Mode>('text');
  const [action, setAction] = useState<Base64Action>('encode');
  const [urlSafe, setUrlSafe] = useState(false);

  // Text mode
  const [textInput, setTextInput] = useState('Hello, World!');

  // File mode
  const [uploadedFileInfo, setUploadedFileInfo] = useState<{
    name: string;
    mime: string;
    bytes: Uint8Array;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [asDataUrl, setAsDataUrl] = useState(false);
  const [base64FileInput, setBase64FileInput] = useState('');

  const textSizeError = useMemo(() => checkSizeLimit(textInput), [textInput]);
  const fileTextSizeError = useMemo(
    () => checkSizeLimit(base64FileInput),
    [base64FileInput]
  );

  const textOutput = useMemo(() => {
    if (mode !== 'text' || textSizeError) {
      return { value: '', error: null };
    }
    try {
      if (action === 'encode') {
        return {
          value: encodeTextToBase64(textInput, urlSafe),
          error: null,
        };
      }
      return {
        value: decodeBase64ToText(textInput),
        error: null,
      };
    } catch (err) {
      return {
        value: '',
        error: err instanceof Error ? err.message : "This isn't valid Base64.",
      };
    }
  }, [mode, action, textInput, urlSafe, textSizeError]);

  const encodedFileOutput = useMemo(() => {
    if (!uploadedFileInfo) return '';
    return asDataUrl
      ? buildDataUrl(uploadedFileInfo.bytes, uploadedFileInfo.mime)
      : encodeBytesToBase64(uploadedFileInfo.bytes, false);
  }, [uploadedFileInfo, asDataUrl]);

  const decodedFileResult = useMemo(() => {
    if (mode !== 'file' || action !== 'decode' || fileTextSizeError) {
      return { bytes: null, detected: null, error: null };
    }
    if (base64FileInput.trim() === '') {
      return { bytes: null, detected: null, error: null };
    }
    try {
      const bytes = decodeBase64ToBytes(base64FileInput);
      const detected = detectBinaryFileType(bytes);
      return { bytes, detected, error: null };
    } catch (err) {
      return {
        bytes: null,
        detected: null,
        error: err instanceof Error ? err.message : "This isn't valid Base64.",
      };
    }
  }, [mode, action, base64FileInput, fileTextSizeError]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const tooBig = checkSizeLimit(file.size);
    if (tooBig) {
      setFileError(tooBig);
      setUploadedFileInfo(null);
      return;
    }

    setFileError(null);
    const bytes = new Uint8Array(await file.arrayBuffer());
    setUploadedFileInfo({
      name: file.name,
      mime: file.type || 'application/octet-stream',
      bytes,
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SegmentedToggle<Base64Mode>
            label="Input type"
            value={mode}
            onChange={(next) => {
              setMode(next);
              setFileError(null);
            }}
            options={[
              { value: 'text', label: 'Text' },
              { value: 'file', label: 'File' },
            ]}
          />
          <SegmentedToggle<Base64Action>
            label="Direction"
            value={action}
            onChange={(next) => {
              setAction(next);
              setFileError(null);
            }}
            options={[
              { value: 'encode', label: 'Encode' },
              { value: 'decode', label: 'Decode' },
            ]}
          />
        </div>

        {mode === 'text' && action === 'encode' && (
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={urlSafe}
              onChange={(e) => setUrlSafe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            <span>URL-safe (- and _, no = padding)</span>
          </label>
        )}

        {mode === 'file' && action === 'encode' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <label
                htmlFor={fileInputId}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 cursor-pointer focus-within:outline-2 focus-within:outline-sky-600"
              >
                <span>Choose file to encode</span>
                <input
                  id={fileInputId}
                  type="file"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <span className="ml-2 text-xs text-slate-500">Max 10 MB</span>
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={asDataUrl}
                onChange={(e) => setAsDataUrl(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Output as data URL</span>
            </label>
          </div>
        )}
      </div>

      {mode === 'text' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TextAreaField
            label={action === 'encode' ? 'Plain text' : 'Base64 input'}
            value={textInput}
            onChange={setTextInput}
            rows={9}
            monospace={action === 'decode'}
            error={textSizeError ?? textOutput.error}
          />
          <div className="space-y-3">
            <TextAreaField
              label={action === 'encode' ? 'Base64 output' : 'Decoded text'}
              value={textOutput.value}
              onChange={() => {}}
              rows={9}
              readOnly
              monospace={action === 'encode'}
            />
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                text={textOutput.value}
                label="Base64 text result"
                buttonText="Copy result"
                disabled={!textOutput.value}
              />
              <button
                type="button"
                disabled={!textOutput.value}
                onClick={() =>
                  downloadText(
                    textOutput.value,
                    action === 'encode'
                      ? 'toolshark-encoded.txt'
                      : 'toolshark-decoded.txt'
                  )
                }
                className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
              >
                Download .txt
              </button>
            </div>
          </div>
        </div>
      ) : action === 'encode' ? (
        <div className="space-y-4">
          {fileError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {fileError}
            </p>
          )}
          {uploadedFileInfo && (
            <p className="text-xs text-slate-600">
              Encoded <strong className="text-slate-900">{uploadedFileInfo.name}</strong> (
              {formatBytes(uploadedFileInfo.bytes.byteLength)})
            </p>
          )}
          <TextAreaField
            label="File Base64 output"
            value={encodedFileOutput}
            onChange={() => {}}
            rows={10}
            readOnly
            placeholder="Choose a file above (up to 10 MB) to see its Base64 output"
          />
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton
              text={encodedFileOutput}
              label="file Base64 output"
              buttonText="Copy Base64"
              disabled={!encodedFileOutput}
            />
            <button
              type="button"
              disabled={!encodedFileOutput}
              onClick={() =>
                downloadText(encodedFileOutput, 'toolshark-file-base64.txt')
              }
              className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
            >
              Download .txt
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <TextAreaField
            label="Base64 or data URL input"
            value={base64FileInput}
            onChange={setBase64FileInput}
            rows={10}
            placeholder="Paste raw Base64 or a data:...;base64,... string"
            error={fileTextSizeError ?? decodedFileResult.error}
          />
          {decodedFileResult.bytes && decodedFileResult.detected && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  File ready: toolshark-decoded.{decodedFileResult.detected.ext}
                </p>
                <p className="text-xs text-slate-700">
                  Detected {decodedFileResult.detected.mime} &middot;{' '}
                  {formatBytes(decodedFileResult.bytes.byteLength)}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadBytes(
                    decodedFileResult.bytes!,
                    `toolshark-decoded.${decodedFileResult.detected!.ext}`,
                    decodedFileResult.detected!.mime
                  )
                }
                className="rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                Download toolshark-decoded.{decodedFileResult.detected.ext}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default withToolErrorBoundary(Base64EncoderDecoder);
