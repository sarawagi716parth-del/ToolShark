import { useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { runImageJob } from '../../../lib/image/workerClient';
import { outputFilename } from '../../../lib/shared/files';
import { parseNumber } from '../../../lib/shared/number';
import FileDropzone from '../../ui/FileDropzone';
import FileQueue from '../../ui/FileQueue';
import NumberField from '../../ui/NumberField';
import SelectField from '../../ui/SelectField';
import { useFileQueue } from '../../ui/useFileQueue';

const PRESET_KBS = [20, 50, 100, 200, 500] as const;

type OutputFmt = 'image/jpeg' | 'image/webp';

function formatSiKbAndBytes(bytes: number): string {
  const kb = (bytes / 1000).toFixed(1);
  return `${kb} KB (${bytes.toLocaleString()} bytes)`;
}

function ImageCompressor() {
  const [preset, setPreset] = useState<string>('50');
  const [customInput, setCustomInput] = useState('75');
  const [outputMime, setOutputMime] = useState<OutputFmt>('image/jpeg');
  const { items, addFiles, updateItem, removeItem, clearAll } = useFileQueue();

  const customVal = parseNumber(customInput);
  const customError =
    preset === 'custom' &&
    customVal !== null &&
    (customVal < 5 || customVal > 5000)
      ? 'Target must be between 5 KB and 5000 KB'
      : null;

  const targetKB =
    preset === 'custom'
      ? customError || customVal === null
        ? null
        : customVal
      : Number(preset);

  const processBatch = async (
    entries: { id: string; file: File }[],
    kb: number,
    mime: OutputFmt
  ) => {
    const ext = mime === 'image/webp' ? 'webp' : 'jpg';
    for (const entry of entries) {
      updateItem(entry.id, { status: 'processing', error: undefined, note: undefined });
      try {
        const res = await runImageJob({
          op: 'compressToTarget',
          file: entry.file,
          fileType: entry.file.type,
          targetKB: kb,
          outputMime: mime,
        });
        updateItem(entry.id, {
          status: 'done',
          resultBlob: res.blob,
          outputName: outputFilename(entry.file.name, `${kb}kb`, ext),
          dimensions: `${res.width} x ${res.height} px`,
          resultSizeLabel: formatSiKbAndBytes(res.blob.size),
          note: res.note,
        });
      } catch (err) {
        updateItem(entry.id, {
          status: 'error',
          error:
            err instanceof Error ? err.message : 'Failed to compress image.',
        });
      }
    }
  };

  const handleFiles = (files: File[]) => {
    const added = addFiles(files, true);
    if (targetKB === null) {
      for (const item of added) {
        updateItem(item.id, {
          status: 'error',
          error: 'Enter a valid target size between 5 and 5000 KB.',
        });
      }
      return;
    }
    void processBatch(
      added.map((a) => ({ id: a.id, file: a.file })),
      targetKB,
      outputMime
    );
  };

  const handleRecompressAll = () => {
    if (targetKB === null || items.length === 0) return;
    void processBatch(
      items.map((i) => ({ id: i.id, file: i.file })),
      targetKB,
      outputMime
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div>
          <span className="block text-sm font-medium text-slate-700 mb-2">
            Target file size
          </span>
          <div className="flex flex-wrap gap-2">
            {PRESET_KBS.map((kb) => {
              const active = preset === String(kb);
              return (
                <button
                  key={kb}
                  type="button"
                  onClick={() => setPreset(String(kb))}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                    active
                      ? 'border-sky-700 bg-sky-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {kb} KB
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setPreset('custom')}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                preset === 'custom'
                  ? 'border-sky-700 bg-sky-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Custom
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Targets use 1 KB = 1,000 bytes (SI) so files pass both 1,000-byte and 1,024-byte portal limits.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {preset === 'custom' && (
            <NumberField
              label="Custom target size"
              value={customInput}
              onChange={(raw) => setCustomInput(raw)}
              suffix="KB"
              helpText="5 to 5000 KB"
              error={customError}
            />
          )}
          <SelectField
            label="Output format"
            value={outputMime}
            onChange={(val) => setOutputMime(val as OutputFmt)}
            options={[
              { value: 'image/jpeg', label: 'JPG (best compatibility)' },
              { value: 'image/webp', label: 'WebP (smaller files)' },
            ]}
          />
        </div>

        {items.length > 0 && targetKB !== null && (
          <button
            type="button"
            onClick={handleRecompressAll}
            className="rounded-lg border border-sky-600 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-700 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Re-compress {items.length} {items.length === 1 ? 'image' : 'images'} with current settings
          </button>
        )}
      </div>

      <FileDropzone
        accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,.jpg,.jpeg,.png,.webp,.avif,.bmp,.gif"
        multiple={true}
        maxFiles={20}
        maxFileSizeMB={50}
        currentCount={items.length}
        helpText="Supports JPG, PNG, WebP, AVIF, BMP, GIF. Up to 20 files at once."
        onFiles={handleFiles}
      />

      <FileQueue
        items={items}
        zipFilename="toolshark-compressed-images.zip"
        onRemove={removeItem}
        onClear={clearAll}
      />
    </div>
  );
}

export default withToolErrorBoundary(ImageCompressor);
