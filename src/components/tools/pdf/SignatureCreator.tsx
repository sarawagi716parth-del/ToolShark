import { useEffect, useId, useRef, useState } from 'react';
import {
  findNonTransparentBounds,
  removeWhiteBackground,
} from '../../../lib/pdf/sign/backgroundRemoval';
import FileDropzone from '../../ui/FileDropzone';
import SegmentedToggle from '../../ui/SegmentedToggle';

export interface CreatedSignature {
  dataUrl: string;
  bytes: Uint8Array;
  width: number;
  height: number;
}

type CreatorTab = 'draw' | 'type' | 'upload';
type PenColor = '#111827' | '#1d4ed8';
type PenThickness = 'thin' | 'medium' | 'thick';

interface StrokePoint {
  x: number;
  y: number;
}

interface DrawnStroke {
  color: PenColor;
  width: number;
  points: StrokePoint[];
}

const PEN_WIDTHS: Record<PenThickness, number> = {
  thin: 2.2,
  medium: 4.5,
  thick: 7.5,
};

const TYPE_FONTS = [
  { id: 'dancing', family: 'Dancing Script', weight: '700', label: 'Classic Script' },
  { id: 'great-vibes', family: 'Great Vibes', weight: '400', label: 'Formal Calligraphy' },
  { id: 'caveat', family: 'Caveat', weight: '700', label: 'Natural Pen' },
] as const;

const STORAGE_KEY = 'toolshark_saved_signature';

async function canvasToTrimmedPng(
  source: HTMLCanvasElement,
  padding = 8
): Promise<CreatedSignature | null> {
  const ctx = source.getContext('2d');
  if (!ctx) return null;
  const imgData = ctx.getImageData(0, 0, source.width, source.height);
  const bounds = findNonTransparentBounds(
    imgData.data,
    source.width,
    source.height,
    padding
  );
  if (!bounds) return null;

  const trimmed = document.createElement('canvas');
  trimmed.width = bounds.width;
  trimmed.height = bounds.height;
  const tCtx = trimmed.getContext('2d');
  if (!tCtx) return null;

  tCtx.drawImage(
    source,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height
  );

  const blob = await new Promise<Blob | null>((resolve) => {
    trimmed.toBlob((b) => resolve(b), 'image/png');
  });
  if (!blob) return null;

  const bytes = new Uint8Array(await blob.arrayBuffer());
  const dataUrl = trimmed.toDataURL('image/png');

  trimmed.width = 0;
  trimmed.height = 0;

  return {
    dataUrl,
    bytes,
    width: bounds.width,
    height: bounds.height,
  };
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface SignatureCreatorProps {
  activeSignature: CreatedSignature | null;
  onSignatureChange: (sig: CreatedSignature | null) => void;
}

export default function SignatureCreator({
  activeSignature,
  onSignatureChange,
}: SignatureCreatorProps) {
  const [tab, setTab] = useState<CreatorTab>('draw');

  // Draw state
  const [penColor, setPenColor] = useState<PenColor>('#111827');
  const [penThickness, setPenThickness] = useState<PenThickness>('medium');
  const [strokeCount, setStrokeCount] = useState(0);
  const strokesRef = useRef<DrawnStroke[]>([]);
  const activeStrokeRef = useRef<DrawnStroke | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Type state
  const [typedName, setTypedName] = useState('');
  const [selectedFontId, setSelectedFontId] =
    useState<(typeof TYPE_FONTS)[number]['id']>('dancing');
  const [typedColor, setTypedColor] = useState<PenColor>('#111827');

  // Upload state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [removeBg, setRemoveBg] = useState(true);
  const [bgThreshold, setBgThreshold] = useState(230);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Saved localStorage signature state (off by default)
  const [rememberDevice, setRememberDevice] = useState(false);
  const rememberDeviceRef = useRef(false);
  rememberDeviceRef.current = rememberDevice;
  const [savedSignature, setSavedSignature] = useState<CreatedSignature | null>(null);

  const nameId = useId();
  const thresholdId = useId();
  const removeBgId = useId();
  const rememberId = useId();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        dataUrl?: string;
        width?: number;
        height?: number;
      };
      if (
        typeof parsed.dataUrl === 'string' &&
        parsed.dataUrl.startsWith('data:image/png;base64,') &&
        typeof parsed.width === 'number' &&
        typeof parsed.height === 'number'
      ) {
        setSavedSignature({
          dataUrl: parsed.dataUrl,
          bytes: dataUrlToUint8Array(parsed.dataUrl),
          width: parsed.width,
          height: parsed.height,
        });
      }
    } catch {
      // Ignore storage read failures gracefully
    }
  }, []);

  const persistSignature = (sig: CreatedSignature | null) => {
    if (!sig) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          dataUrl: sig.dataUrl,
          width: sig.width,
          height: sig.height,
        })
      );
      setSavedSignature(sig);
    } catch {
      // Ignore storage quota/access errors
    }
  };

  const commitSignature = (sig: CreatedSignature | null) => {
    onSignatureChange(sig);
    if (sig && rememberDeviceRef.current) {
      persistSignature(sig);
    }
  };

  const redrawCanvas = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const all = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    for (const stroke of all) {
      if (stroke.points.length === 0) continue;
      ctx.strokeStyle = stroke.color;
      ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.points.length === 1) {
        const pt = stroke.points[0];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, stroke.width / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length - 1; i += 1) {
        const curr = stroke.points[i];
        const next = stroke.points[i + 1];
        const midX = (curr.x + next.x) / 2;
        const midY = (curr.y + next.y) / 2;
        ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
      }
      const last = stroke.points[stroke.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const exportDrawn = async () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    if (strokesRef.current.length === 0) {
      commitSignature(null);
      return;
    }
    const sig = await canvasToTrimmedPng(canvas);
    commitSignature(sig);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    activeStrokeRef.current = {
      color: penColor,
      width: PEN_WIDTHS[penThickness],
      points: [pt],
    };
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    activeStrokeRef.current.points.push(getCanvasPoint(e));
    redrawCanvas();
  };

  const finishStroke = async (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
    await exportDrawn();
  };

  const handleUndo = async () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
    await exportDrawn();
  };

  const handleClearDraw = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawCanvas();
    commitSignature(null);
  };

  // Render typed signature after local fonts finish loading
  useEffect(() => {
    if (tab !== 'type') return;
    const text = typedName.trim();
    if (!text) {
      commitSignature(null);
      return;
    }

    let cancelled = false;
    const fontMeta =
      TYPE_FONTS.find((f) => f.id === selectedFontId) ?? TYPE_FONTS[0];

    (async () => {
      try {
        await document.fonts.load(`${fontMeta.weight} 72px "${fontMeta.family}"`, text);
        await document.fonts.ready;
      } catch {
        // Proceed with available fallback if font check throws
      }
      if (cancelled) return;

      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 260;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = typedColor;
      ctx.font = `${fontMeta.weight} 86px "${fontMeta.family}", cursive`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 40);

      const sig = await canvasToTrimmedPng(canvas, 10);
      canvas.width = 0;
      canvas.height = 0;
      if (!cancelled) {
        commitSignature(sig);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tab, typedName, selectedFontId, typedColor]);

  // Process uploaded signature image cleanly with optional white-background removal
  useEffect(() => {
    if (tab !== 'upload' || !uploadedFile) return;
    let cancelled = false;
    setUploadError(null);

    (async () => {
      let bitmap: ImageBitmap | null = null;
      const canvas = document.createElement('canvas');
      try {
        bitmap = await createImageBitmap(uploadedFile, {
          imageOrientation: 'from-image',
        });
        if (cancelled) return;

        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
        const w = Math.max(1, Math.round(bitmap.width * scale));
        const h = Math.max(1, Math.round(bitmap.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable.');

        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(bitmap, 0, 0, w, h);

        if (removeBg) {
          const imgData = ctx.getImageData(0, 0, w, h);
          const stripped = removeWhiteBackground(imgData.data, w, h, bgThreshold);
          const nextImageData = new ImageData(new Uint8ClampedArray(stripped), w, h);
          ctx.putImageData(nextImageData, 0, 0);
        }

        const sig = await canvasToTrimmedPng(canvas, 6);
        if (!sig) {
          setUploadError('No visible ink remained after removing the white background.');
          commitSignature(null);
          return;
        }
        if (!cancelled) {
          commitSignature(sig);
        }
      } catch (err) {
        if (!cancelled) {
          setUploadError(
            err instanceof Error ? err.message : 'Could not read that signature image.'
          );
          commitSignature(null);
        }
      } finally {
        bitmap?.close();
        canvas.width = 0;
        canvas.height = 0;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tab, uploadedFile, removeBg, bgThreshold]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">1. Create your signature</h2>
        {savedSignature && (
          <div className="flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1">
            <img
              src={savedSignature.dataUrl}
              alt="Saved signature"
              className="h-6 w-auto max-w-[90px] object-contain"
            />
            <button
              type="button"
              onClick={() => onSignatureChange(savedSignature)}
              className="text-xs font-semibold text-sky-700 hover:underline focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              Use saved
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.removeItem(STORAGE_KEY);
                } catch {
                  // ignore
                }
                setSavedSignature(null);
                setRememberDevice(false);
              }}
              className="text-xs font-medium text-slate-600 hover:text-red-600"
            >
              Forget
            </button>
          </div>
        )}
      </div>

      <SegmentedToggle<CreatorTab>
        label="Signature method"
        value={tab}
        onChange={(nextTab) => setTab(nextTab)}
        options={[
          { value: 'draw', label: 'Draw' },
          { value: 'type', label: 'Type' },
          { value: 'upload', label: 'Upload' },
        ]}
      />

      {tab === 'draw' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Pen:</span>
              <button
                type="button"
                aria-pressed={penColor === '#111827'}
                onClick={() => setPenColor('#111827')}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  penColor === '#111827'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                Black
              </button>
              <button
                type="button"
                aria-pressed={penColor === '#1d4ed8'}
                onClick={() => setPenColor('#1d4ed8')}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  penColor === '#1d4ed8'
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-blue-700'
                }`}
              >
                Blue
              </button>
              <span className="text-xs font-medium text-slate-600 ml-1">Size:</span>
              {(['thin', 'medium', 'thick'] as PenThickness[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={penThickness === t}
                  onClick={() => setPenThickness(t)}
                  className={`rounded-md border px-2 py-1 text-xs capitalize ${
                    penThickness === t
                      ? 'border-sky-600 bg-sky-50 font-semibold text-sky-800'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={strokeCount === 0}
                onClick={handleUndo}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Undo
              </button>
              <button
                type="button"
                disabled={strokeCount === 0}
                onClick={handleClearDraw}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/50 overflow-hidden">
            <canvas
              ref={drawCanvasRef}
              width={640}
              height={220}
              aria-label="Draw your signature here"
              style={{ touchAction: 'none' }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              className="block w-full h-44 sm:h-48 cursor-crosshair touch-none bg-transparent"
            />
          </div>
          <p className="text-xs text-slate-500">
            Draw inside the box with your mouse, trackpad, finger, or stylus.
          </p>
        </div>
      )}

      {tab === 'type' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label
                htmlFor={nameId}
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Your name
              </label>
              <input
                id={nameId}
                type="text"
                value={typedName}
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Type your signature name"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Ink:</span>
              <button
                type="button"
                aria-pressed={typedColor === '#111827'}
                onClick={() => setTypedColor('#111827')}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                  typedColor === '#111827'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                Black
              </button>
              <button
                type="button"
                aria-pressed={typedColor === '#1d4ed8'}
                onClick={() => setTypedColor('#1d4ed8')}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                  typedColor === '#1d4ed8'
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-300 bg-white text-blue-700'
                }`}
              >
                Blue
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Handwriting font style">
            {TYPE_FONTS.map((font) => {
              const active = selectedFontId === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedFontId(font.id)}
                  className={`rounded-xl border p-3 text-center transition-colors focus-visible:outline-2 focus-visible:outline-sky-600 ${
                    active
                      ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-600'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p
                    style={{
                      fontFamily: `"${font.family}", cursive`,
                      fontWeight: font.weight,
                      color: typedColor,
                    }}
                    className="text-2xl truncate min-h-[34px]"
                  >
                    {typedName.trim() || 'Alex Morgan'}
                  </p>
                  <span className="mt-1 block text-[11px] font-medium text-slate-500">
                    {font.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'upload' && (
        <div className="space-y-3">
          <FileDropzone
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple={false}
            maxFiles={1}
            maxFileSizeMB={20}
            currentCount={uploadedFile ? 1 : 0}
            helpText="Upload a photo or scan of your signature (JPG, PNG, or WebP)."
            onFiles={(files) => {
              if (files[0]) setUploadedFile(files[0]);
            }}
          />

          <div className="flex flex-wrap items-center gap-4">
            <label htmlFor={removeBgId} className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                id={removeBgId}
                type="checkbox"
                checked={removeBg}
                onChange={(e) => setRemoveBg(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              Remove white background
            </label>

            {removeBg && (
              <div className="flex items-center gap-2">
                <label htmlFor={thresholdId} className="text-xs font-medium text-slate-600">
                  Threshold: {bgThreshold}
                </label>
                <input
                  id={thresholdId}
                  type="range"
                  min={140}
                  max={250}
                  value={bgThreshold}
                  onChange={(e) => setBgThreshold(Number(e.target.value))}
                  className="w-32 accent-sky-600"
                />
              </div>
            )}
          </div>

          {uploadError && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {uploadError}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <label htmlFor={rememberId} className="inline-flex items-center gap-2 text-xs text-slate-700">
          <input
            id={rememberId}
            type="checkbox"
            checked={rememberDevice}
            onChange={(e) => {
              const checked = e.target.checked;
              rememberDeviceRef.current = checked;
              setRememberDevice(checked);
              if (checked && activeSignature) {
                persistSignature(activeSignature);
              }
            }}
            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
          />
          Remember this signature on this device
        </label>

        {activeSignature ? (
          <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
            <span>Signature ready</span>
            <img
              src={activeSignature.dataUrl}
              alt="Active signature preview"
              className="h-8 w-auto max-w-[120px] rounded border border-slate-200 bg-white px-1.5 py-0.5 object-contain"
            />
          </div>
        ) : (
          <span className="text-xs text-slate-500">No active signature yet</span>
        )}
      </div>
    </div>
  );
}
