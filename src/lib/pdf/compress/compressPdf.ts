import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
} from 'pdf-lib';
import { roundTo } from '../../shared/number';
import { loadPdfDocument, sanitizePdfMetadata } from '../loadPdf';
import { decodeFlateImage } from './flateDecode';
import {
  COMPRESSION_LEVELS,
  type CompressionPreset,
  type CompressPdfOptions,
  type CompressPdfResult,
  type DecodedRasterImage,
  type EncodedJpegResult,
  type ImageCodec,
  TARGET_SIZE_LADDER,
} from './types';

const MIN_RECOMPRESS_BYTES = 10 * 1024; // 10 KB

interface ImageCandidate {
  ref: PDFRef;
  originalStream: PDFRawStream;
  filter: 'DCTDecode' | 'FlateDecode';
  width: number;
  height: number;
  colors: 1 | 3;
  gray: boolean;
  predictor: number;
  columns: number;
  decoded: DecodedRasterImage;
}

function recordSkip(skipReasons: Record<string, number>, reason: string): void {
  skipReasons[reason] = (skipReasons[reason] ?? 0) + 1;
}

function resolveNumber(doc: PDFDocument, val: unknown): number | null {
  const looked = val instanceof PDFRef ? doc.context.lookup(val) : val;
  return looked instanceof PDFNumber ? looked.asNumber() : null;
}

function unwrapFilterName(
  doc: PDFDocument,
  rawFilter: unknown
): { name: string } | { skipReason: string } {
  const looked = rawFilter instanceof PDFRef ? doc.context.lookup(rawFilter) : rawFilter;
  if (looked instanceof PDFName) {
    return { name: looked.decodeText() };
  }
  if (looked instanceof PDFArray) {
    if (looked.size() === 0) {
      return { skipReason: 'unsupported filter' };
    }
    if (looked.size() > 1) {
      return { skipReason: 'multiple filters' };
    }
    const first = doc.context.lookup(looked.get(0));
    if (first instanceof PDFName) {
      return { name: first.decodeText() };
    }
  }
  return { skipReason: 'unsupported filter' };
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
  rawParms: unknown,
  width: number,
  expectedColors: 1 | 3
): { predictor: number; columns: number } | { skipReason: string } {
  if (!rawParms) {
    return { predictor: 1, columns: width };
  }
  let looked = rawParms instanceof PDFRef ? doc.context.lookup(rawParms) : rawParms;
  if (looked instanceof PDFArray) {
    looked = looked.size() > 0 ? doc.context.lookup(looked.get(0)) : undefined;
  }
  if (!looked) {
    return { predictor: 1, columns: width };
  }
  if (!(looked instanceof PDFDict)) {
    return { skipReason: 'unsupported DecodeParms' };
  }

  const bpc = resolveNumber(doc, looked.get(PDFName.of('BitsPerComponent')));
  if (bpc !== null && bpc !== 8) {
    return { skipReason: 'unsupported bit depth' };
  }
  const parmsColors = resolveNumber(doc, looked.get(PDFName.of('Colors')));
  if (parmsColors !== null && parmsColors !== expectedColors) {
    return { skipReason: 'unsupported DecodeParms colours' };
  }

  const predictor = resolveNumber(doc, looked.get(PDFName.of('Predictor'))) ?? 1;
  if (predictor !== 1 && (predictor < 10 || predictor > 15)) {
    return { skipReason: 'unsupported Flate predictor' };
  }

  const columns = resolveNumber(doc, looked.get(PDFName.of('Columns'))) ?? width;
  if (!Number.isInteger(columns) || columns < width) {
    return { skipReason: 'unsupported Flate columns' };
  }

  return { predictor, columns };
}

function applyEncodedImage(
  doc: PDFDocument,
  candidate: ImageCandidate,
  encoded: EncodedJpegResult
): void {
  const newDict = candidate.originalStream.dict.clone(doc.context);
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

async function applyPresetAndSave(
  doc: PDFDocument,
  candidates: ReadonlyArray<ImageCandidate>,
  preset: CompressionPreset,
  codec: ImageCodec,
  onProgress?: (current: number, total: number) => void
): Promise<{ bytes: Uint8Array; recompressedCount: number; unchangedCount: number }> {
  let recompressedCount = 0;
  let unchangedCount = 0;

  for (let i = 0; i < candidates.length; i += 1) {
    const candidate = candidates[i];
    onProgress?.(i + 1, candidates.length);

    const encoded = await codec.encodeJpeg(
      candidate.decoded,
      preset.maxDimension,
      preset.quality
    );

    if (encoded.bytes.length < candidate.originalStream.contents.length) {
      applyEncodedImage(doc, candidate, encoded);
      recompressedCount += 1;
    } else {
      doc.context.assign(candidate.ref, candidate.originalStream);
      unchangedCount += 1;
    }
  }

  sanitizePdfMetadata(doc, { keepTitle: false });
  const saved = await doc.save({ useObjectStreams: true });
  return { bytes: saved, recompressedCount, unchangedCount };
}

/**
 * Compresses a PDF by re-compressing eligible /DCTDecode and /FlateDecode images
 * using an injected ImageCodec (canvas in browser, mockable in unit tests).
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

  // Second pass: collect eligible image metadata before decoding
  interface PendingDecode {
    ref: PDFRef;
    stream: PDFRawStream;
    filter: 'DCTDecode' | 'FlateDecode';
    width: number;
    height: number;
    colors: 1 | 3;
    gray: boolean;
    predictor: number;
    columns: number;
  }

  const pending: PendingDecode[] = [];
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

    const filterInfo = unwrapFilterName(doc, obj.dict.get(PDFName.of('Filter')));
    if ('skipReason' in filterInfo) {
      skippedCount += 1;
      recordSkip(skipReasons, filterInfo.skipReason);
      continue;
    }
    if (filterInfo.name !== 'DCTDecode' && filterInfo.name !== 'FlateDecode') {
      skippedCount += 1;
      recordSkip(skipReasons, filterInfo.name);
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
    if (filterInfo.name === 'FlateDecode') {
      const parmsInfo = inspectFlateDecodeParms(
        doc,
        obj.dict.get(PDFName.of('DecodeParms')),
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
      filter: filterInfo.name,
      width,
      height,
      colors: csInfo.colors,
      gray: csInfo.gray,
      predictor,
      columns,
    });
  }

  // Decode each candidate once so target-size ladder steps reuse the bitmap
  const candidates: ImageCandidate[] = [];
  try {
    for (const item of pending) {
      try {
        let decoded: DecodedRasterImage;
        if (item.filter === 'DCTDecode') {
          decoded = await codec.decodeJpeg(item.stream.contents, item.gray);
        } else {
          const rgba = decodeFlateImage(
            item.stream.contents,
            item.width,
            item.height,
            item.colors,
            item.predictor,
            item.columns
          );
          decoded = await codec.decodeRgba(
            rgba,
            item.width,
            item.height,
            item.gray
          );
        }
        candidates.push({
          ref: item.ref,
          originalStream: item.stream,
          filter: item.filter,
          width: item.width,
          height: item.height,
          colors: item.colors,
          gray: item.gray,
          predictor: item.predictor,
          columns: item.columns,
          decoded,
        });
      } catch {
        skippedCount += 1;
        recordSkip(skipReasons, 'decode failed');
      }
    }

    if (options.mode === 'level') {
      const preset = COMPRESSION_LEVELS[options.level ?? 'recommended'];
      const pass = await applyPresetAndSave(doc, candidates, preset, codec, onProgress);

      if (pass.bytes.length >= originalBytes) {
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
        bytes: pass.bytes,
        originalBytes,
        compressedBytes: pass.bytes.length,
        recompressedCount: pass.recompressedCount,
        skippedCount,
        skipReasons,
      };
    }

    // Target size mode: walk ladder until compressed output <= targetKB * 1000
    const targetKB = options.targetKB ?? 200;
    if (!Number.isFinite(targetKB) || targetKB <= 0) {
      throw new Error('Target size in KB must be greater than zero.');
    }
    const targetBytes = Math.round(targetKB * 1000);

    let bestBytes: Uint8Array = original;
    let bestRecompressed = 0;

    for (const preset of TARGET_SIZE_LADDER) {
      const pass = await applyPresetAndSave(
        doc,
        candidates,
        preset,
        codec,
        onProgress
      );

      if (pass.bytes.length < bestBytes.length) {
        bestBytes = pass.bytes;
        bestRecompressed = pass.recompressedCount;
      }

      if (pass.bytes.length <= targetBytes) {
        const finalIsOriginal = bestBytes === original;
        return {
          bytes: bestBytes,
          originalBytes,
          compressedBytes: bestBytes.length,
          recompressedCount: finalIsOriginal ? 0 : pass.recompressedCount,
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
      notice: `Couldn't get under ${targetDisplay} KB. Smallest possible: ${smallestKB} KB. This PDF has a lot of text or vector content that can't be shrunk further.`,
    };
  } finally {
    for (const candidate of candidates) {
      candidate.decoded.dispose();
    }
  }
}
