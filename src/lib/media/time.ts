/**
 * Parses a time string in `mm:ss.s` (or `hh:mm:ss.s` or plain `ss.s`) into seconds.
 * Returns null if the input is empty, negative, non-finite, or malformed.
 */
export function parseMediaTime(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (!trimmed.includes(':')) {
    if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
    const secs = Number(trimmed);
    return Number.isFinite(secs) && secs >= 0 ? secs : null;
  }

  const parts = trimmed.split(':');
  if (parts.length < 2 || parts.length > 3) return null;

  if (parts.length === 2) {
    const [minStr, secStr] = parts;
    if (!/^\d+$/.test(minStr) || !/^\d+(\.\d+)?$/.test(secStr)) {
      return null;
    }
    const mins = Number(minStr);
    const secs = Number(secStr);
    if (!Number.isFinite(mins) || !Number.isFinite(secs) || secs >= 60) {
      return null;
    }
    return mins * 60 + secs;
  }

  const [hrStr, minStr, secStr] = parts;
  if (
    !/^\d+$/.test(hrStr) ||
    !/^\d{1,2}$/.test(minStr) ||
    !/^\d+(\.\d+)?$/.test(secStr)
  ) {
    return null;
  }
  const hrs = Number(hrStr);
  const mins = Number(minStr);
  const secs = Number(secStr);
  if (
    !Number.isFinite(hrs) ||
    !Number.isFinite(mins) ||
    !Number.isFinite(secs) ||
    mins >= 60 ||
    secs >= 60
  ) {
    return null;
  }
  return hrs * 3600 + mins * 60 + secs;
}

/**
 * Formats seconds cleanly as `m:ss.s` (or `h:mm:ss.s` for >= 1 hour).
 */
export function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0:00.0';
  }
  const tenthsTotal = Math.round(seconds * 10);
  const wholeSeconds = Math.floor(tenthsTotal / 10);
  const tenths = tenthsTotal % 10;

  const hrs = Math.floor(wholeSeconds / 3600);
  const mins = Math.floor((wholeSeconds % 3600) / 60);
  const secs = wholeSeconds % 60;

  const secPart = `${String(secs).padStart(2, '0')}.${tenths}`;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${secPart}`;
  }
  return `${mins}:${secPart}`;
}

/**
 * Computes evenly spaced frame timestamps in seconds for animated GIF sampling.
 */
export function gifFrameTimestamps(
  startSec: number,
  lengthSec: number,
  fps: number
): number[] {
  if (
    !Number.isFinite(startSec) ||
    !Number.isFinite(lengthSec) ||
    !Number.isFinite(fps) ||
    startSec < 0 ||
    lengthSec <= 0 ||
    fps <= 0
  ) {
    return [];
  }
  const count = Math.max(1, Math.round(lengthSec * fps));
  const step = 1 / fps;
  const timestamps: number[] = [];
  for (let i = 0; i < count; i += 1) {
    timestamps.push(Math.round((startSec + i * step) * 1000) / 1000);
  }
  return timestamps;
}
