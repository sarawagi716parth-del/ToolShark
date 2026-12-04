import { useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  computeAspectLockedHeight,
  computeAspectLockedWidth,
  RESIZE_PRESETS,
  type ResizeFitMode,
} from '../../../lib/image/resizeMath';
import { type OutputImageMime } from '../../../lib/image/imageProcessor';
import { runImageJob } from '../../../lib/image/workerClient';
import { outputFilename } from '../../../lib/shared/files';
import { parseNumber } from '../../../lib/shared/number';
import FileDropzone from '../../ui/FileDropzone';
import FileQueue from '../../ui/FileQueue';
import NumberField from '../../ui/NumberField';
import SegmentedToggle from '../../ui/SegmentedToggle';
import SelectField from '../../ui/SelectField';
import { useFileQueue } from '../../ui/useFileQueue';

type ResizeMode = 'pixels' | 'percent' | 'preset';

const PRESET_OPTIONS = RESIZE_PRESETS.map((p) => ({
  value: p.id,
  label: `${p.label} (${p.width} x ${p.height} px)`,
}));

const FORMAT_OPTIONS = [
  { value: 'image/jpeg', label: 'JPG (fills transparency with white)' },
  { value: 'image/png', label: 'PNG (lossless, keeps transparency)' },
  { value: 'image/webp', label: 'WebP' },
];

function ImageResizer() {
  const [mode, setMode] = useState<ResizeMode>('pixels');
  const [widthInput, setWidthInput] = useState('600');
  const [heightInput, setHeightInput] = useState('600');
  const [lockAspect, setLockAspect] = useState(true);
  const [sourceRatio, setSourceRatio] = useState<{ w: number; h: number } | null>(
    null
  );
  const [percentInput, setPercentInput] = useState('50');
  const [presetId, setPresetId] = useState(RESIZE_PRESETS[2].id); // Exam photo 200x230
  const [fitMode, setFitMode] = useState<ResizeFitMode>('crop');
  const [maxKbInput, setMaxKbInput] = useState('');
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');

  const { items, addFiles, updateItem, removeItem, clearAll } = useFileQueue();

  const selectedPreset =
    RESIZE_PRESETS.find((p) => p.id === presetId) ?? RESIZE_PRESETS[0];

  const wVal = parseNumber(widthInput);
  const hVal = parseNumber(heightInput);
  const pctVal = parseNumber(percentInput);
  const maxKbTrimmed = maxKbInput.trim();
  const maxKbVal = maxKbTrimmed ? parseNumber(maxKbInput) : null;

  const widthError =
    mode === 'pixels' && wVal !== null && (wVal < 1 || wVal > 12000)
      ? 'Width must be 1 to 12000 px'
      : null;
  const heightError =
    mode === 'pixels' && hVal !== null && (hVal < 1 || hVal > 12000)
      ? 'Height must be 1 to 12000 px'
      : null;
  const percentError =
    mode === 'percent' && pctVal !== null && (pctVal < 1 || pctVal > 500)
      ? 'Percentage must be 1 to 500%'
      : null;
  const maxKbError =
    maxKbTrimmed !== ''
      ? maxKbVal === null
        ? 'Enter a valid number'
        : maxKbVal < 5 || maxKbVal > 5000
          ? 'Max size must be 5 to 5000 KB'
          : null
      : null;

  const isConfigValid =
    !maxKbError &&
    ((mode === 'pixels' &&
      wVal !== null &&
      hVal !== null &&
      !widthError &&
      !heightError) ||
      (mode === 'percent' && pctVal !== null && !percentError) ||
      mode === 'preset');

  const handleWidthChange = (raw: string, parsed: number | null) => {
    setWidthInput(raw);
    if (lockAspect && parsed !== null && parsed >= 1 && sourceRatio) {
      setHeightInput(
        String(
          computeAspectLockedHeight(sourceRatio.w, sourceRatio.h, Math.round(parsed))
        )
      );
    }
  };

  const handleHeightChange = (raw: string, parsed: number | null) => {
    setHeightInput(raw);
    if (lockAspect && parsed !== null && parsed >= 1 && sourceRatio) {
      setWidthInput(
        String(
          computeAspectLockedWidth(sourceRatio.w, sourceRatio.h, Math.round(parsed))
        )
      );
    }
  };

  const processBatch = async (entries: { id: string; file: File }[]) => {
    const ext =
      outputMime === 'image/png'
        ? 'png'
        : outputMime === 'image/webp'
          ? 'webp'
          : 'jpg';
    const targetW =
      mode === 'preset'
        ? selectedPreset.width
        : mode === 'pixels'
          ? Math.round(wVal ?? 600)
          : undefined;
    const targetH =
      mode === 'preset'
        ? selectedPreset.height
        : mode === 'pixels'
          ? Math.round(hVal ?? 600)
          : undefined;

    for (const entry of entries) {
      updateItem(entry.id, { status: 'processing', error: undefined, note: undefined });
      try {
        const res = await runImageJob({
          op: 'resize',
          file: entry.file,
          fileType: entry.file.type,
          mode,
          width: targetW,
          height: targetH,
          percent: mode === 'percent' ? (pctVal ?? 50) : undefined,
          fitMode,
          outputMime,
          maxTargetKB: maxKbTrimmed && maxKbVal ? maxKbVal : undefined,
        });
        updateItem(entry.id, {
          status: 'done',
          resultBlob: res.blob,
          outputName: outputFilename(entry.file.name, `${res.width}x${res.height}`, ext),
          dimensions: `${res.width} x ${res.height} px`,
          resultSizeLabel: `${(res.blob.size / 1000).toFixed(1)} KB (${res.blob.size.toLocaleString()} bytes)`,
          note: res.note,
        });
      } catch (err) {
        updateItem(entry.id, {
          status: 'error',
          error: err instanceof Error ? err.message : 'Failed to resize image.',
        });
      }
    }
  };

  const handleFiles = async (files: File[]) => {
    const added = addFiles(files, true);
    if (files[0] && !sourceRatio && typeof createImageBitmap === 'function') {
      try {
        const bmp = await createImageBitmap(files[0], {
          imageOrientation: 'from-image',
        });
        setSourceRatio({ w: bmp.width, h: bmp.height });
        bmp.close();
      } catch {
        // Ignore ratio detection errors.
      }
    }
    if (!isConfigValid) {
      for (const item of added) {
        updateItem(item.id, {
          status: 'error',
          error: 'Fix the resize settings above before processing.',
        });
      }
      return;
    }
    void processBatch(added.map((a) => ({ id: a.id, file: a.file })));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <SegmentedToggle
          label="Resize mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'pixels', label: 'Pixels' },
            { value: 'percent', label: 'Percentage' },
            { value: 'preset', label: 'Presets' },
          ]}
        />

        {mode === 'pixels' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberField
                label="Width"
                value={widthInput}
                onChange={handleWidthChange}
                suffix="px"
                error={widthError}
              />
              <NumberField
                label="Height"
                value={heightInput}
                onChange={handleHeightChange}
                suffix="px"
                error={heightError}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={lockAspect}
                onChange={(e) => setLockAspect(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Lock aspect ratio (updates partner dimension from first image)</span>
            </label>
          </div>
        )}

        {mode === 'percent' && (
          <div className="max-w-xs">
            <NumberField
              label="Scale percentage"
              value={percentInput}
              onChange={(raw) => setPercentInput(raw)}
              suffix="%"
              helpText="1% to 500%"
              error={percentError}
            />
          </div>
        )}

        {mode === 'preset' && (
          <div className="space-y-2">
            <SelectField
              label="Preset size"
              value={presetId}
              onChange={setPresetId}
              options={PRESET_OPTIONS}
              helpText={selectedPreset.description}
            />
            <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-1.5">
              Always check your form&apos;s exact size requirement.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {mode !== 'percent' && (
            <SegmentedToggle
              label="When ratio differs"
              value={fitMode}
              onChange={setFitMode}
              options={[
                { value: 'crop', label: 'Crop to fill' },
                { value: 'fit', label: 'Fit inside' },
              ]}
            />
          )}
          <NumberField
            label="Max file size (optional)"
            value={maxKbInput}
            onChange={(raw) => setMaxKbInput(raw)}
            suffix="KB"
            placeholder="e.g. 50"
            requiredMessage=""
            error={maxKbError}
          />
          <SelectField
            label="Output format"
            value={outputMime}
            onChange={(val) => setOutputMime(val as OutputImageMime)}
            options={FORMAT_OPTIONS}
          />
        </div>

        {items.length > 0 && isConfigValid && (
          <button
            type="button"
            onClick={() =>
              void processBatch(items.map((i) => ({ id: i.id, file: i.file })))
            }
            className="rounded-lg border border-sky-600 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-700 hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Re-process {items.length} {items.length === 1 ? 'image' : 'images'} with current settings
          </button>
        )}
      </div>

      <FileDropzone
        accept="image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,.jpg,.jpeg,.png,.webp,.avif,.bmp,.gif"
        multiple={true}
        maxFiles={20}
        maxFileSizeMB={50}
        currentCount={items.length}
        helpText="Supports JPG, PNG, WebP, AVIF, BMP, GIF. Up to 20 files."
        onFiles={(files) => void handleFiles(files)}
      />

      <FileQueue
        items={items}
        zipFilename="toolshark-resized-images.zip"
        onRemove={removeItem}
        onClear={clearAll}
      />
    </div>
  );
}

export default withToolErrorBoundary(ImageResizer);
