import exifr from 'exifr';
import { roundTo } from '../shared/number';

export interface ExifSummary {
  hasMetadata: boolean;
  camera: string | null;
  dateTaken: string | null;
  gps: string | null;
  hasGps: boolean;
  software: string | null;
  otherTagCount: number;
  orientation: number | null;
}

const KNOWN_KEYS = new Set([
  'Make',
  'Model',
  'DateTimeOriginal',
  'CreateDate',
  'ModifyDate',
  'latitude',
  'longitude',
  'GPSLatitude',
  'GPSLongitude',
  'GPSLatitudeRef',
  'GPSLongitudeRef',
  'Software',
  'Orientation',
]);

function formatTagDate(val: unknown): string | null {
  if (val instanceof Date && Number.isFinite(val.getTime())) {
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    const hh = String(val.getUTCHours()).padStart(2, '0');
    const mm = String(val.getUTCMinutes()).padStart(2, '0');
    return `${y}-${m}-${d} ${hh}:${mm}`;
  }
  if (typeof val === 'string' && val.trim()) {
    return val.trim();
  }
  return null;
}

export async function readExifSummary(blob: Blob): Promise<ExifSummary> {
  let raw: Record<string, unknown> | undefined;
  try {
    const buffer = await blob.arrayBuffer();
    if (buffer.byteLength === 0) {
      raw = undefined;
    } else {
      raw = (await exifr.parse(buffer, {
        tiff: true,
        exif: true,
        gps: true,
        iptc: true,
        xmp: true,
        icc: false,
        translateValues: false,
      })) as Record<string, unknown> | undefined;
    }
  } catch {
    raw = undefined;
  }

  if (!raw || typeof raw !== 'object' || Object.keys(raw).length === 0) {
    return {
      hasMetadata: false,
      camera: null,
      dateTaken: null,
      gps: null,
      hasGps: false,
      software: null,
      otherTagCount: 0,
      orientation: null,
    };
  }

  const make = typeof raw.Make === 'string' ? raw.Make.trim() : '';
  const model = typeof raw.Model === 'string' ? raw.Model.trim() : '';
  const camera =
    make && model
      ? model.toLowerCase().startsWith(make.toLowerCase())
        ? model
        : `${make} ${model}`
      : model || make || null;

  const dateTaken =
    formatTagDate(raw.DateTimeOriginal) ??
    formatTagDate(raw.CreateDate) ??
    formatTagDate(raw.ModifyDate);

  const lat = typeof raw.latitude === 'number' && Number.isFinite(raw.latitude)
    ? raw.latitude
    : null;
  const lon = typeof raw.longitude === 'number' && Number.isFinite(raw.longitude)
    ? raw.longitude
    : null;
  const hasGps = lat !== null && lon !== null;
  const gps = hasGps ? `${roundTo(lat, 6)}, ${roundTo(lon, 6)}` : null;

  const software =
    typeof raw.Software === 'string' && raw.Software.trim()
      ? raw.Software.trim()
      : null;

  const orientation =
    typeof raw.Orientation === 'number' && Number.isFinite(raw.Orientation)
      ? raw.Orientation
      : null;

  const otherTagCount = Object.keys(raw).filter((k) => !KNOWN_KEYS.has(k)).length;

  return {
    hasMetadata: true,
    camera,
    dateTaken,
    gps,
    hasGps,
    software,
    otherTagCount,
    orientation,
  };
}
