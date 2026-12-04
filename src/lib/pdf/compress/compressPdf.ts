import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNull,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
} from 'pdf-lib';
import { roundTo } from '../../shared/number';
import { loadPdfDocument, sanitizePdfMetadata } from '../loadPdf';
import {
  decodeAscii85,
  decodeAsciiHex,
  decodeFlateStream,
} from './filters';
import { decodeFlateImage } from './flateDecode';
import {
  COMPRESSION_LEVELS,
  type CompressPdfOptions,
  type CompressPdfResult,
  type DecodedRasterImage,
  type EncodedJpegResult,
  type ImageCodec,
  TARGET_SIZE_LADDER,
} from './types';

const MIN_RECOMPRESS_BYTES = 10 * 1024; // 10 KB

type OuterFilterName = 'ASCII85Decode' | 'ASCIIHexDecode' | 'FlateDecode';
type InnerFilterName = 'DCTDecode' | 'FlateDecode';

interface PendingCandidate {
  ref: PDFRef;
  stream: PDFRawStream;
  outerFilters: OuterFilterName[];
  finalFilter: InnerFilterName;
  width: number;
  height: number;
  colors: 1 | 3;
  gray: boolean;
  predictor: number;
  columns: number;
}

function recordSkip(skipReasons: Record<string, number>, reason: string): void {
  skipReasons[reason] = (skipReasons[reason] ?? 0) + 1;
}

function resolveNumber(doc: PDFDocument, val: unknown): number | null {
  const looked = val instanceof PDFRef ? doc.context.lookup(val) : val;
  return looked instanceof PDFNumber ? looked.asNumber() : null;
}

function canonicalFilterName(raw: string): string {
  switch (raw) {
    case 'A85':
      return 'ASCII85Decode';
    case 'AHx':
      return 'ASCIIHexDecode';
    case 'Fl':
      return 'FlateDecode';
    case 'DCT':
      return 'DCTDecode';
    default:
      return raw;
  }
}

function parseFilterChain(
  doc: PDFDocument,
  rawFilter: unknown
): { filters: string[] } | { skipReason: string } {
  const looked = rawFilter instanceof PDFRef ? doc.context.lookup(rawFilter) : rawFilter;
  if (looked instanceof PDFName) {
    return { filters: [canonicalFilterName(looked.decodeText())] };
  }
  if (looked instanceof PDFArray && looked.size() >= 1) {
    const names: string[] = [];
    for (let i = 0; i < looked.size(); i += 1) {
      const entry = doc.context.lookup(looked.get(i));
      if (!(entry instanceof PDFName)) {
        return { skipReason: 'unsupported filter' };
      }
      names.push(canonicalFilterName(entry.decodeText()));
    }
    return { filters: names };
  }
  return { skipReason: 'unsupported filter' };
}

function extractAlignedDecodeParms(
  doc: PDFDocument,
  rawParms: unknown,
  filterCount: number
): Array<PDFDict | null> | { skipReason: string } {
  const result = new Array<PDFDict | null>(filterCount).fill(null);
  if (!rawParms) {
    return result;
  }
  const looked = rawParms instanceof PDFRef ? doc.context.lookup(rawParms) : rawParms;
  if (looked === PDFNull || looked === undefined) {
    return result;
  }
  if (looked instanceof PDFDict) {
    if (filterCount === 1) {
      result[0] = looked;
      return result;
    }
    // Single dict alongside a multi-filter chain: attach cautiously to first entry
    result[0] = looked;
    return result;
  }
  if (looked instanceof PDFArray) {
    for (let i = 0; i < Math.min(looked.size(), filterCount); i += 1) {
      const entry = doc.context.lookup(looked.get(i));
      if (entry === undefined || entry === PDFNull) {
        result[i] = null;
      } else if (entry instanceof PDFDict) {
        result[i] = entry;
      } else {
        return { skipReason: 'unsupported DecodeParms' };
      }
    }
    return result;
  }
  return { skipReason: 'unsupported DecodeParms' };
}

function inspectColorSpace(
  doc: PDFDocument,
  rawCs: unknown
): { colors: 1 | 3; gray: boolean } | { skipReason: string } {
  const looked = rawCs instanceof PDFRef ? doc.context.lookup(rawCs) : rawCs;
  if (looked instanceof PDFName) {
    const csName = looked.decodeText();
    if (csName === 'DeviceRGB') return { colors: 3, gray: false };
    if (csName === 'DeviceGray') return { colors: 1, gray: true };
    if (csName === 'DeviceCMYK') return { skipReason: 'CMYK colour' };
    if (csName === 'Indexed') return { skipReason: 'indexed colour' };
    return { skipReason: `${csName} colour` };
  }
  if (looked instanceof PDFArray && looked.size() >= 1) {
    const first = doc.context.lookup(looked.get(0));
    if (first instanceof PDFName) {
      const kind = first.decodeText();
      if (kind === 'ICCBased' && looked.size() >= 2) {
        const iccStream = doc.context.lookup(looked.get(1));
        if (iccStream instanceof PDFStream) {
          const n = resolveNumber(doc, iccStream.dict.get(PDFName.of('N')));
          if (n === 1) return { colors: 1, gray: true };
          if (n === 3) return { colors: 3, gray: false };
          if (n === 4) return { skipReason: 'CMYK colour' };
        }
        return { skipReason: 'unsupported ICC colour' };
      }
      if (kind === 'DeviceCMYK') return { skipReason: 'CMYK colour' };
      if (kind === 'Indexed') return { skipReason: 'indexed colour' };
      return { skipReason: `${kind} colour` };
    }
  }
  return { skipReason: 'unsupported colour space' };
}

function isDefaultDecodeArray(
  doc: PDFDocument,
  rawDecode: unknown,
  colors: 1 | 3
): boolean {
  if (!rawDecode) return true;
  const looked = rawDecode instanceof PDFRef ? doc.context.lookup(rawDecode) : rawDecode;
  if (!(looked instanceof PDFArray)) return false;
  if (looked.size() !== colors * 2) return false;
  for (let i = 0; i < looked.size(); i += 1) {
    const num = resolveNumber(doc, looked.get(i));
    const expected = i % 2 === 0 ? 0 : 1;
    if (num === null || Math.abs(num - expected) > 1e-6) {
      return false;
    }
  }
  return true;
}

function inspectFlateDecodeParms(
  doc: PDFDocument,
  parmsDict: PDFDict | null,
  width: number,
  expectedColors: 1 | 3
): { predictor: number; columns: number } | { skipReason: string } {
  if (!parmsDict) {
    return { predictor: 1, columns: width };
  }

  const bpc = resolveNumber(doc, parmsDict.get(PDFName.of('BitsPerComponent')));
  if (bpc !== null && bpc !== 8) {
    return { skipReason: 'unsupported bit depth' };
  }
  const parmsColors = resolveNumber(doc, parmsDict.get(PDFName.of('Colors')));
  if (parmsColors !== null && parmsColors !== expectedColors) {
    return { skipReason: 'unsupported DecodeParms colours' };
  }

  const predictor = resolveNumber(doc, parmsDict.get(PDFName.of('Predictor'))) ?? 1;
  if (predictor !== 1 && (predictor < 10 || predictor > 15)) {
    return { skipReason: 'unsupported Flate predictor' };
  }

  const columns = resolveNumber(doc, parmsDict.get(PDFName.of('Columns'))) ?? width;
  if (!Number.isInteger(columns) || columns < width) {
    return { skipReason: 'unsupported Flate columns' };
  }

  return { predictor, columns };
}

function applyEncodedImage(
  doc: PDFDocument,
  candidate: PendingCandidate,
  encoded: EncodedJpegResult
): void {
  const newDict = candidate.stream.dict.clone(doc.context);
  newDict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
  newDict.set(PDFName.of('Width'), PDFNumber.of(encoded.width));
  newDict.set(PDFName.of('Height'), PDFNumber.of(encoded.height));
  newDict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));

  const outComponents = encoded.components ?? (candidate.gray ? 1 : 3);
  newDict.set(
    PDFName.of('ColorSpace'),
    outComponents === 1 ? PDFName.of('DeviceGray') : PDFName.of('DeviceRGB')
  );
  newDict.delete(PDFName.of('DecodeParms'));
  newDict.delete(PDFName.of('Decode'));
  newDict.set(PDFName.of('Length'), PDFNumber.of(encoded.bytes.length));

  const nextStream = PDFRawStream.of(newDict, encoded.bytes);
  doc.context.assign(candidate.ref, nextStream);
}

async function decodeCandidateBitmap(
  candidate: PendingCandidate,
  codec: ImageCodec
): Promise<DecodedRasterImage> {
  let bytes = candidate.stream.contents;

  for (const filter of candidate.outerFilters) {
    if (filter === 'ASCII85Decode') {
      bytes = decodeAscii85(bytes);
    } else if (filter === 'ASCIIHexDecode') {
      bytes = decodeAsciiHex(bytes);
    } else {
      bytes = decodeFlateStream(bytes);
    }
  }

  if (candidate.finalFilter === 'DCTDecode') {
    return codec.decodeJpeg(bytes, candidate.gray);
  }

  const rgba = decodeFlateImage(
    bytes,
    candidate.width,
    candidate.height,
    candidate.colors,
    candidate.predictor,
    candidate.columns
  );
  return codec.decodeRgba(rgba, candidate.width, candidate.height, candidate.gray);
}

function validateAndCollectCandidates(doc: PDFDocument): {
  pending: PendingCandidate[];
  skippedCount: number;
  skipReasons: Record<string, number>;
} {
  // First pass: identify all streams referenced as /SMask by any image
  const sMaskRefs = new Set<PDFRef>();
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFStream)) continue;
    const subtype = doc.context.lookup(obj.dict.get(PDFName.of('Subtype')));
    if (subtype !== PDFName.of('Image')) continue;
    const smaskVal = obj.dict.get(PDFName.of('SMask'));
    if (smaskVal instanceof PDFRef) {
      sMaskRefs.add(smaskVal);
    }
  }

  const pending: PendingCandidate[] = [];
  const skipReasons: Record<string, number> = {};
  let skippedCount = 0;

  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const subtype = doc.context.lookup(obj.dict.get(PDFName.of('Subtype')));
    if (subtype !== PDFName.of('Image')) continue;

    if (sMaskRefs.has(ref)) {
      skippedCount += 1;
      recordSkip(skipReasons, 'soft mask');
      continue;
    }

    const imageMask = doc.context.lookup(obj.dict.get(PDFName.of('ImageMask')));
    if (imageMask === PDFBool.True) {
      skippedCount += 1;
      recordSkip(skipReasons, 'ImageMask');
      continue;
    }

    // Colour-key transparency (/Mask as array) breaks with lossy JPEG compression
    const maskVal = doc.context.lookup(obj.dict.get(PDFName.of('Mask')));
    if (maskVal instanceof PDFArray) {
      skippedCount += 1;
      recordSkip(skipReasons, 'colour-key transparency');
      continue;
    }

    const parsedFilters = parseFilterChain(doc, obj.dict.get(PDFName.of('Filter')));
    if ('skipReason' in parsedFilters) {
      skippedCount += 1;
      recordSkip(skipReasons, parsedFilters.skipReason);
      continue;
    }

    const filters = parsedFilters.filters;
    const finalRaw = filters[filters.length - 1];
    const outerRaw = filters.slice(0, -1);

    if (finalRaw !== 'DCTDecode' && finalRaw !== 'FlateDecode') {
      skippedCount += 1;
      recordSkip(
        skipReasons,
        filters.length > 1 ? 'unsupported filter chain' : finalRaw
      );
      continue;
    }

    const validOuter = outerRaw.every(
      (f): f is OuterFilterName =>
        f === 'ASCII85Decode' || f === 'ASCIIHexDecode' || f === 'FlateDecode'
    );
    if (!validOuter) {
      skippedCount += 1;
      recordSkip(skipReasons, 'unsupported filter chain');
      continue;
    }

    const alignedParms = extractAlignedDecodeParms(
      doc,
      obj.dict.get(PDFName.of('DecodeParms')),
      filters.length
    );
    if ('skipReason' in alignedParms) {
      skippedCount += 1;
      recordSkip(skipReasons, alignedParms.skipReason);
      continue;
    }

    // Check outer filters for any Predictor other than 1
    let outerUnsupported = false;
    for (let i = 0; i < outerRaw.length; i += 1) {
      const parms = alignedParms[i];
      if (!parms) continue;
      const pred = resolveNumber(doc, parms.get(PDFName.of('Predictor')));
      if (pred !== null && pred !== 1) {
        outerUnsupported = true;
        break;
      }
    }
    if (outerUnsupported) {
      skippedCount += 1;
      recordSkip(skipReasons, 'unsupported filter chain');
      continue;
    }

    const bpc = resolveNumber(doc, obj.dict.get(PDFName.of('BitsPerComponent')));
    if (bpc !== 8) {
      skippedCount += 1;
      recordSkip(skipReasons, 'unsupported bit depth');
      continue;
    }

    const csInfo = inspectColorSpace(doc, obj.dict.get(PDFName.of('ColorSpace')));
    if ('skipReason' in csInfo) {
      skippedCount += 1;
      recordSkip(skipReasons, csInfo.skipReason);
      continue;
    }

    if (!isDefaultDecodeArray(doc, obj.dict.get(PDFName.of('Decode')), csInfo.colors)) {
      skippedCount += 1;
      recordSkip(skipReasons, 'custom Decode array');
      continue;
    }

    if (obj.contents.length < MIN_RECOMPRESS_BYTES) {
      skippedCount += 1;
      recordSkip(skipReasons, 'under 10 KB');
      continue;
    }

    const width = resolveNumber(doc, obj.dict.get(PDFName.of('Width')));
    const height = resolveNumber(doc, obj.dict.get(PDFName.of('Height')));
    if (
      width === null ||
      height === null ||
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 1 ||
      height < 1
    ) {
      skippedCount += 1;
      recordSkip(skipReasons, 'invalid dimensions');
      continue;
    }

    let predictor = 1;
    let columns = width;
    if (finalRaw === 'FlateDecode') {
      const finalParms = alignedParms[filters.length - 1] ?? null;
      const parmsInfo = inspectFlateDecodeParms(
        doc,
        finalParms,
        width,
        csInfo.colors
      );
      if ('skipReason' in parmsInfo) {
        skippedCount += 1;
        recordSkip(skipReasons, parmsInfo.skipReason);
        continue;
      }
      predictor = parmsInfo.predictor;
      columns = parmsInfo.columns;
    }

    pending.push({
      ref,
      stream: obj,
      outerFilters: outerRaw,
      finalFilter: finalRaw,
      width,
      height,
      colors: csInfo.colors,
      gray: csInfo.gray,
      predictor,
      columns,
    });
  }

  return { pending, skippedCount, skipReasons };
}

/**
 * Compresses a PDF by re-compressing eligible image streams one decoded bitmap at a time
 * so browser memory stays bounded regardless of page count.
 */
export async function compressPdf(
  inputBytes: Uint8Array | ArrayBuffer,
  options: CompressPdfOptions,
  codec: ImageCodec,
  onProgress?: (current: number, total: number) => void
): Promise<CompressPdfResult> {
  const original =
    inputBytes instanceof Uint8Array
      ? inputBytes
      : new Uint8Array(inputBytes);
  const originalBytes = original.byteLength;
  const doc = await loadPdfDocument(original);

  if (options.mode === 'target') {
    const targetKB = options.targetKB ?? 200;
    if (!Number.isFinite(targetKB) || targetKB <= 0) {
      throw new Error('Target size in KB must be greater than zero.');
    }
    const targetBytes = Math.round(targetKB * 1000);
    if (originalBytes <= targetBytes) {
      return {
        bytes: original,
        originalBytes,
        compressedBytes: originalBytes,
        recompressedCount: 0,
        skippedCount: 0,
        skipReasons: {},
        notice: `Already under ${roundTo(targetKB, 1)} KB. No compression needed.`,
      };
    }
  }

  const { pending, skippedCount: initialSkipped, skipReasons } =
    validateAndCollectCandidates(doc);
  let skippedCount = initialSkipped;

  if (options.mode === 'level') {
    const preset = COMPRESSION_LEVELS[options.level ?? 'recommended'];
    let recompressedCount = 0;

    for (let i = 0; i < pending.length; i += 1) {
      const candidate = pending[i];
      onProgress?.(i + 1, pending.length);

      let decoded: DecodedRasterImage | null = null;
      try {
        decoded = await decodeCandidateBitmap(candidate, codec);
        const encoded = await codec.encodeJpeg(
          decoded,
          preset.maxDimension,
          preset.quality
        );
        if (encoded.bytes.length < candidate.stream.contents.length) {
          applyEncodedImage(doc, candidate, encoded);
          recompressedCount += 1;
        }
      } catch {
        skippedCount += 1;
        recordSkip(skipReasons, 'decode failed');
      } finally {
        decoded?.dispose();
      }
    }

    sanitizePdfMetadata(doc, { keepTitle: false });
    const saved = await doc.save({ useObjectStreams: true });

    if (saved.length >= originalBytes) {
      return {
        bytes: original,
        originalBytes,
        compressedBytes: originalBytes,
        recompressedCount: 0,
        skippedCount,
        skipReasons,
        notice:
          "This PDF is already well optimised. We couldn't make it smaller.",
      };
    }

    return {
      bytes: saved,
      originalBytes,
      compressedBytes: saved.length,
      recompressedCount,
      skippedCount,
      skipReasons,
    };
  }

  // Target size mode: decode & encode all ladder steps one image at a time, then pick first fitting step
  const targetKB = options.targetKB ?? 200;
  const targetBytes = Math.round(targetKB * 1000);

  interface PerImageLadder {
    candidate: PendingCandidate;
    byStep: Array<EncodedJpegResult | null>;
  }
  const imageLadders: PerImageLadder[] = [];

  for (let i = 0; i < pending.length; i += 1) {
    const candidate = pending[i];
    onProgress?.(i + 1, pending.length);

    let decoded: DecodedRasterImage | null = null;
    try {
      decoded = await decodeCandidateBitmap(candidate, codec);
      const byStep: Array<EncodedJpegResult | null> = [];
      for (const preset of TARGET_SIZE_LADDER) {
        const encoded = await codec.encodeJpeg(
          decoded,
          preset.maxDimension,
          preset.quality
        );
        byStep.push(
          encoded.bytes.length < candidate.stream.contents.length ? encoded : null
        );
      }
      imageLadders.push({ candidate, byStep });
    } catch {
      skippedCount += 1;
      recordSkip(skipReasons, 'decode failed');
    } finally {
      decoded?.dispose();
    }
  }

  let bestBytes: Uint8Array = original;
  let bestRecompressed = 0;

  for (let stepIdx = 0; stepIdx < TARGET_SIZE_LADDER.length; stepIdx += 1) {
    let recompressedCount = 0;
    for (const entry of imageLadders) {
      const encoded = entry.byStep[stepIdx];
      if (encoded) {
        applyEncodedImage(doc, entry.candidate, encoded);
        recompressedCount += 1;
      } else {
        doc.context.assign(entry.candidate.ref, entry.candidate.stream);
      }
    }

    sanitizePdfMetadata(doc, { keepTitle: false });
    const saved = await doc.save({ useObjectStreams: true });

    if (saved.length < bestBytes.length) {
      bestBytes = saved;
      bestRecompressed = recompressedCount;
    }

    if (saved.length <= targetBytes) {
      const isOriginal = bestBytes === original;
      return {
        bytes: bestBytes,
        originalBytes,
        compressedBytes: bestBytes.length,
        recompressedCount: isOriginal ? 0 : recompressedCount,
        skippedCount,
        skipReasons,
      };
    }
  }

  const smallestKB = roundTo(bestBytes.length / 1000, 1);
  const targetDisplay = roundTo(targetKB, 1);
  return {
    bytes: bestBytes,
    originalBytes,
    compressedBytes: bestBytes.length,
    recompressedCount: bestBytes === original ? 0 : bestRecompressed,
    skippedCount,
    skipReasons,
    notice: `Couldn't get under ${targetDisplay} KB. Smallest possible: ${smallestKB} KB. Try a larger target, or split the PDF and compress the parts separately.`,
  };
}
