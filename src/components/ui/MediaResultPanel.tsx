import { formatCodecName, formatDurationCompact } from '../../lib/media/naming';
import type { MediaProcessResult } from '../../lib/media/mediaProcessor';
import { formatBytes, percentSaved } from '../../lib/shared/files';

export interface MediaResultPanelProps {
  result: MediaProcessResult;
  originalSizeBytes?: number;
  onDownload: () => void;
}

export default function MediaResultPanel({
  result,
  originalSizeBytes,
  onDownload,
}: MediaResultPanelProps) {
  const sizeBytes = result.bytes.length;
  const savedPct =
    originalSizeBytes && originalSizeBytes > 0 && sizeBytes < originalSizeBytes
      ? percentSaved(originalSizeBytes, sizeBytes)
      : null;

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-semibold text-emerald-950 truncate">
            {result.outputName}
          </p>
          <p className="text-xs text-emerald-900">
            {formatBytes(sizeBytes)}
            {savedPct !== null && ` (${savedPct}% smaller)`}
            {' · '}
            {formatDurationCompact(result.durationSec)}
            {result.op === 'gif'
              ? ` · ${result.width} × ${result.height} · ${result.frameCount} frames`
              : result.video
                ? ` · ${result.video.displayWidth} × ${result.video.displayHeight} · ${formatCodecName(result.video.codec)}`
                : ''}
            {result.op === 'conversion' && result.audio
              ? ` · ${formatCodecName(result.audio.codec)}`
              : ''}
          </p>
          {result.op === 'conversion' && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-emerald-900 pt-0.5">
              {result.video && (
                <span>
                  Video:{' '}
                  <strong>
                    {result.reEncodedVideo
                      ? 'Re-encoded'
                      : 'No quality loss (copied)'}
                  </strong>
                </span>
              )}
              {result.audio && (
                <span>
                  Audio:{' '}
                  <strong>
                    {result.reEncodedAudio
                      ? 'Re-encoded'
                      : 'No quality loss (copied)'}
                  </strong>
                </span>
              )}
              {result.audioPlanLabel && <span>{result.audioPlanLabel}</span>}
              {result.video &&
                !result.reEncodedVideo &&
                (!result.audio || !result.reEncodedAudio) &&
                !result.alreadyUnderTarget && (
                  <span>Converted without re-encoding</span>
                )}
            </div>
          )}
          {result.op === 'conversion' && result.notice && (
            <p className="text-xs font-medium text-amber-900 pt-0.5">
              {result.notice}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onDownload}
          className="shrink-0 self-start sm:self-center rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Download {result.outputName}
        </button>
      </div>
    </div>
  );
}
