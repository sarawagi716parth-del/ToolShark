import { useId, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { outputFilename } from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import FileQueue from '../../ui/FileQueue';
import SelectField from '../../ui/SelectField';
import { useFileQueue } from '../../ui/useFileQueue';

type HeicOutputMime = 'image/jpeg' | 'image/png';

function HeicToJpg() {
  const [outputMime, setOutputMime] = useState<HeicOutputMime>('image/jpeg');
  const [quality, setQuality] = useState(0.9);
  const qualityId = useId();
  const { items, addFiles, updateItem, removeItem, clearAll } = useFileQueue();

  const processBatch = async (
    entries: { id: string; file: File }[],
    mime: HeicOutputMime,
    q: number
  ) => {
    const ext = mime === 'image/png' ? 'png' : 'jpg';
    let heicLib: Awaited<typeof import('heic-to/csp')>;
    try {
      heicLib = await import('heic-to/csp');
    } catch {
      for (const entry of entries) {
        updateItem(entry.id, {
          status: 'error',
          error: 'Could not load the HEIC decoder in this browser.',
        });
      }
      return;
    }

    for (const entry of entries) {
      updateItem(entry.id, { status: 'processing', error: undefined, note: undefined });
      try {
        const validHeic = await heicLib.isHeic(entry.file);
        if (!validHeic) {
          updateItem(entry.id, {
            status: 'error',
            error: `"${entry.file.name}" is not a valid HEIC/HEIF file.`,
          });
          continue;
        }
        const blob = await heicLib.heicTo({
          blob: entry.file,
          type: mime,
          quality: mime === 'image/jpeg' ? q : undefined,
        });
        updateItem(entry.id, {
          status: 'done',
          resultBlob: blob,
          outputName: outputFilename(entry.file.name, '', ext),
        });
      } catch (err) {
        updateItem(entry.id, {
          status: 'error',
          error:
            err instanceof Error
              ? err.message
              : 'Failed to decode HEIC/HEIF file.',
        });
      }
    }
  };

  const handleFiles = (files: File[]) => {
    const added = addFiles(files, false);
    void processBatch(
      added.map((a) => ({ id: a.id, file: a.file })),
      outputMime,
      quality
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <SelectField
            label="Output format"
            value={outputMime}
            onChange={(val) => setOutputMime(val as HeicOutputMime)}
            options={[
              { value: 'image/jpeg', label: 'JPG (smaller file size)' },
              { value: 'image/png', label: 'PNG (lossless)' },
            ]}
          />
          {outputMime === 'image/jpeg' && (
            <div>
              <label
                htmlFor={qualityId}
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                JPG quality: {Math.round(quality * 100)}%
              </label>
              <input
                id={qualityId}
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </div>
          )}
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() =>
              void processBatch(
                items.map((i) => ({ id: i.id, file: i.file })),
                outputMime,
                quality
              )
            }
            className="rounded-lg border border-sky-600 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-700 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Re-convert {items.length} {items.length === 1 ? 'file' : 'files'}
          </button>
        )}
      </div>

      <FileDropzone
        accept=".heic,.heif,image/heic,image/heif"
        multiple={true}
        maxFiles={20}
        maxFileSizeMB={50}
        currentCount={items.length}
        helpText="Accepts .heic and .heif iPhone photos. Up to 20 files."
        onFiles={handleFiles}
      />

      <FileQueue
        items={items}
        zipFilename="toolshark-heic-converted.zip"
        onRemove={removeItem}
        onClear={clearAll}
      />
    </div>
  );
}

export default withToolErrorBoundary(HeicToJpg);
