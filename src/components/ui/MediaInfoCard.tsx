import { formatMediaSummary, type MediaProbeInfo } from '../../lib/media/probe';

export interface MediaInfoCardProps {
  fileName: string;
  probe: MediaProbeInfo;
  onRemove?: () => void;
}

export default function MediaInfoCard({
  fileName,
  probe,
  onRemove,
}: MediaInfoCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
      <div className="min-w-0 space-y-0.5">
        <p className="truncate text-sm font-semibold text-slate-900 max-w-xs sm:max-w-lg">
          {fileName}
        </p>
        <p className="text-xs text-slate-600">{formatMediaSummary(probe)}</p>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Remove file
        </button>
      )}
    </div>
  );
}
