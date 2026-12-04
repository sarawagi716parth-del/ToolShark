import { useId, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import { type OutputImageMime } from '../../../lib/image/imageProcessor';
import { runImageJob } from '../../../lib/image/workerClient';
import { outputFilename } from '../../../lib/shared/files';
import FileDropzone from '../../ui/FileDropzone';
import FileQueue from '../../ui/FileQueue';
import SelectField from '../../ui/SelectField';
import { useFileQueue } from '../../ui/useFileQueue';

let avifSupportPromise: Promise<boolean> | null = null;

function canDecodeAvif(): Promise<boolean> {
  if (avifSupportPromise) return avifSupportPromise;
  avifSupportPromise = new Promise<boolean>((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(false);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img.width > 0 && img.height > 0);
    img.onerror = () => resolve(false);
    // Minimal 1x1 AVIF
    img.src =
      'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
  });
  return avifSupportPromise;
}

function isAvifFile(file: File): boolean {
  return (
    file.type.toLowerCase() === 'image/avif' ||
    file.name.toLowerCase().endsWith('.avif')
  );
}

function isGifFile(file: File): boolean {
  return (
    file.type.toLowerCase() === 'image/gif' ||
    file.name.toLowerCase().endsWith('.gif')
  );
}

function ImageConverter() {
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/webp');
  const [quality, setQuality] = useState(0.9);
  const qualityId = useId();
  const { items, addFiles, updateItem, removeItem, clearAll } = useFileQueue();

  const processBatch = async (
    entries: { id: string; file: File }[],
    mime: OutputImageMime,
    q: number
  ) => {
    const ext =
      mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';

    for (const entry of entries) {
      updateItem(entry.id, { status: 'processing', error: undefined, note: undefined });

      if (isAvifFile(entry.file)) {
        const ok = await canDecodeAvif();
        if (!ok) {
          updateItem(entry.id, {
            status: 'error',
            error: "Your browser can't open AVIF files. Try Chrome or Firefox.",
          });
          continue;
        }
      }

      try {
        const res = await runImageJob({
          op: 'encode',
          file: entry.file,
          fileType: entry.file.type,
          outputMime: mime,
          quality: mime === 'image/png' ? undefined : q,
        });
        const lastDot = entry.file.name.lastIndexOf('.');
        const origExt =
          lastDot > 0 ? entry.file.name.slice(lastDot + 1).toLowerCase() : '';
        const normalizedOrigExt = origExt === 'jpeg' ? 'jpg' : origExt;
        const suffix = normalizedOrigExt === ext ? 'converted' : '';

        updateItem(entry.id, {
          status: 'done',
          resultBlob: res.blob,
          outputName: outputFilename(entry.file.name, suffix, ext),
          dimensions: `${res.width} x ${res.height} px`,
          note: isGifFile(entry.file)
            ? 'Converted first frame of GIF.'
            : undefined,
        });
      } catch (err) {
        updateItem(entry.id, {
          status: 'error',
          error:
            err instanceof Error
              ? err.message
              : 'Could not convert this image.',
        });
      }
    }
  };

  const handleFiles = (files: File[]) => {
    const added = addFiles(files, true);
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
            onChange={(val) => setOutputMime(val as OutputImageMime)}
            options={[
              { value: 'image/webp', label: 'WebP' },
              { value: 'image/jpeg', label: 'JPG (fills transparency with white)' },
              { value: 'image/png', label: 'PNG (lossless)' },
            ]}
          />
          {outputMime !== 'image/png' && (
            <div>
              <label
                htmlFor={qualityId}
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Quality: {Math.round(quality * 100)}%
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

        <p className="text-xs text-slate-600">
          GIF inputs convert the first frame only. JPG outputs fill transparent areas with white.
        </p>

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
            Re-convert {items.length} {items.length === 1 ? 'image' : 'images'}
          </button>
        )}
      </div>

      <FileDropzone
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.avif,.gif,.bmp"
        multiple={true}
        maxFiles={20}
        maxFileSizeMB={50}
        currentCount={items.length}
        helpText="Supports JPG, PNG, WebP, AVIF, GIF (first frame), and BMP. Up to 20 files."
        onFiles={handleFiles}
      />

      <FileQueue
        items={items}
        zipFilename="toolshark-converted-images.zip"
        onRemove={removeItem}
        onClear={clearAll}
      />
    </div>
  );
}

export default withToolErrorBoundary(ImageConverter);
