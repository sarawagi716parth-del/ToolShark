import { useEffect, useState } from 'react';

export interface ConversionProgressProps {
  active: boolean;
  progress: number;
  label?: string;
  onCancel: () => void;
  canceling?: boolean;
}

export default function ConversionProgress({
  active,
  progress,
  label = 'Processing media...',
  onCancel,
  canceling = false,
}: ConversionProgressProps) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!active) {
      setElapsedSec(0);
      return;
    }
    const startMs = Date.now();
    setElapsedSec(0);
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startMs) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [active]);

  if (!active) return null;

  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-medium text-sky-950">
          <span>{label}</span>
          <span className="ml-2 font-mono text-xs text-sky-800">
            {pct}% · {elapsedSec}s elapsed
          </span>
        </div>
        <button
          type="button"
          disabled={canceling}
          onClick={onCancel}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          {canceling ? 'Canceling...' : 'Cancel'}
        </button>
      </div>
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-sky-200"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full bg-sky-700 transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
