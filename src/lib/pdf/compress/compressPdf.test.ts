import { zlibSync } from 'fflate';
import {
  PDFArray,
  PDFBool,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
} from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { compressPdf } from './compressPdf';
import type { DecodedRasterImage, EncodedJpegResult, ImageCodec } from './types';

function makeFillBytes(len: number, seed: number): Uint8Array {
  const b = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    b[i] = (seed + i * 17) & 0xff;
  }
  return b;
}

function encodeAscii85Simple(bytes: Uint8Array): Uint8Array {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 4) {
    const remaining = Math.min(4, bytes.length - i);
    const val =
      (((bytes[i] ?? 0) << 24) |
        ((bytes[i + 1] ?? 0) << 16) |
        ((bytes[i + 2] ?? 0) << 8) |
        (bytes[i + 3] ?? 0)) >>>
      0;
    if (remaining === 4 && val === 0) {
      parts.push('z');
      continue;
    }
    const chars = new Array<string>(5);
    let n = val;
    for (let d = 4; d >= 0; d -= 1) {
      chars[d] = String.fromCharCode((n % 85) + 33);
      n = Math.floor(n / 85);
    }
    parts.push(chars.slice(0, remaining + 1).join(''));
  }
  parts.push('~>');
  return new TextEncoder().encode(parts.join(''));
}

function registerImageStream(
  doc: PDFDocument,
  bytes: Uint8Array,
  extras: Record<string, unknown>
) {
  const dict = doc.context.obj({
    Type: 'XObject',
    Subtype: 'Image',
    Width: 800,
    Height: 600,
    BitsPerComponent: 8,
    Filter: 'DCTDecode',
    ColorSpace: 'DeviceRGB',
    Length: bytes.length,
    ...extras,
  });
  const stream = PDFRawStream.of(dict, bytes);
  return doc.context.register(stream);
}

function createFakeCodec(
  outputSizeFn: (quality: number, maxDimension: number, decoded: DecodedRasterImage) => number
): ImageCodec & { decodeCount: number; maxAlive: number } {
  let alive = 0;
  const codec = {
    decodeCount: 0,
    maxAlive: 0,
    async decodeJpeg(bytes: Uint8Array, gray: boolean): Promise<DecodedRasterImage> {
      codec.decodeCount += 1;
      alive += 1;
      if (alive > codec.maxAlive) codec.maxAlive = alive;
      void bytes;
      return {
        width: 2400,
        height: 1800,
        gray,
        dispose() {
          alive -= 1;
        },
      };
    },
    async decodeRgba(
      _rgba: Uint8ClampedArray,
      width: number,
      height: number,
      gray: boolean
    ): Promise<DecodedRasterImage> {
      codec.decodeCount += 1;
      alive += 1;
      if (alive > codec.maxAlive) codec.maxAlive = alive;
      return {
        width,
        height,
        gray,
        dispose() {
          alive -= 1;
        },
      };
    },
    async encodeJpeg(
      image: DecodedRasterImage,
      maxDimension: number,
      quality: number
    ): Promise<EncodedJpegResult> {
      const size = outputSizeFn(quality, maxDimension, image);
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
      return {
        bytes: makeFillBytes(size, Math.round(quality * 100)),
        width: Math.max(1, Math.round(image.width * scale)),
        height: Math.max(1, Math.round(image.height * scale)),
        components: image.gray ? 1 : 3,
      };
    },
  };
  return codec;
}

describe('compressPdf', () => {
  it('replaces large JPEG streams, updates dictionaries, sets ToolShark metadata, and reduces size', async () => {
    const doc = await PDFDocument.create();
    const img1 = makeFillBytes(30_000, 1);
    const img2 = makeFillBytes(40_000, 2);
    const r1 = registerImageStream(doc, img1, {});
    const r2 = registerImageStream(doc, img2, {});
    const page = doc.addPage([600, 800]);
    page.node.set(
      PDFName.of('Resources'),
      doc.context.obj({ XObject: { Im1: r1, Im2: r2 } })
    );
    const srcBytes = await doc.save();

    const codec = createFakeCodec(() => 5_000);
    const res = await compressPdf(
      srcBytes,
      { mode: 'level', level: 'recommended' },
      codec
    );

    expect(res.recompressedCount).toBe(2);
    expect(res.skippedCount).toBe(0);
    expect(res.compressedBytes).toBeLessThan(srcBytes.length);

    const outDoc = await PDFDocument.load(res.bytes, { updateMetadata: false });
    expect(outDoc.getProducer()).toBe('ToolShark');
    expect(outDoc.getCreator()).toBe('ToolShark');
    const out1 = outDoc.context.lookup(r1) as PDFRawStream;
    const out2 = outDoc.context.lookup(r2) as PDFRawStream;
    expect(out1.contents.length).toBe(5_000);
    expect(out2.contents.length).toBe(5_000);
    expect(out1.dict.get(PDFName.of('Width'))).toEqual(PDFNumber.of(1600));
  });

  it('leaves skipped images byte-for-byte unchanged and preserves SMask references on parent images', async () => {
    const doc = await PDFDocument.create();
    const maskBytes = makeFillBytes(15_000, 10);
    const smaskBytes = makeFillBytes(15_000, 11);
    const cmykBytes = makeFillBytes(15_000, 12);
    const jbig2Bytes = makeFillBytes(15_000, 13);
    const bpc16Bytes = makeFillBytes(15_000, 14);
    const mainWithSmaskBytes = makeFillBytes(35_000, 15);

    const rImageMask = registerImageStream(doc, maskBytes, { ImageMask: true });
    const rSmask = registerImageStream(doc, smaskBytes, { ColorSpace: 'DeviceGray' });
    const rMain = registerImageStream(doc, mainWithSmaskBytes, { SMask: rSmask });
    const rCmyk = registerImageStream(doc, cmykBytes, { ColorSpace: 'DeviceCMYK' });
    const rJbig2 = registerImageStream(doc, jbig2Bytes, { Filter: 'JBIG2Decode' });
    const rBpc16 = registerImageStream(doc, bpc16Bytes, { BitsPerComponent: 16 });

    const page = doc.addPage([600, 800]);
    page.node.set(
      PDFName.of('Resources'),
      doc.context.obj({
        XObject: {
          M: rImageMask,
          Main: rMain,
          C: rCmyk,
          J: rJbig2,
          B16: rBpc16,
        },
      })
    );
    const srcBytes = await doc.save();

    const codec = createFakeCodec(() => 3_000);
    const res = await compressPdf(
      srcBytes,
      { mode: 'level', level: 'recommended' },
      codec
    );

    expect(res.recompressedCount).toBe(1);
    expect(res.skippedCount).toBe(5);

    const outDoc = await PDFDocument.load(res.bytes, { updateMetadata: false });
    expect((outDoc.context.lookup(rImageMask) as PDFRawStream).contents).toEqual(maskBytes);
    expect((outDoc.context.lookup(rSmask) as PDFRawStream).contents).toEqual(smaskBytes);
    expect((outDoc.context.lookup(rCmyk) as PDFRawStream).contents).toEqual(cmykBytes);
    expect((outDoc.context.lookup(rJbig2) as PDFRawStream).contents).toEqual(jbig2Bytes);
    expect((outDoc.context.lookup(rBpc16) as PDFRawStream).contents).toEqual(bpc16Bytes);

    const outMain = outDoc.context.lookup(rMain) as PDFRawStream;
    expect(outMain.contents.length).toBe(3_000);
    expect(outMain.dict.get(PDFName.of('SMask'))).toEqual(rSmask);
    expect(outMain.dict.get(PDFName.of('ImageMask'))).not.toBe(PDFBool.True);
  });

  it('keeps the original stream when re-encoding produces larger bytes and notices when already optimal', async () => {
    const doc = await PDFDocument.create();
    const imgBytes = makeFillBytes(20_000, 3);
    const r1 = registerImageStream(doc, imgBytes, {});
    const page = doc.addPage([600, 800]);
    page.node.set(PDFName.of('Resources'), doc.context.obj({ XObject: { Im1: r1 } }));
    doc.setProducer('ToolShark');
    doc.setCreator('ToolShark');
    const srcBytes = await doc.save({ useObjectStreams: true });

    const codec = createFakeCodec(() => 25_000);
    const firstPass = await compressPdf(
      srcBytes,
      { mode: 'level', level: 'recommended' },
      codec
    );

    expect(firstPass.recompressedCount).toBe(0);
    const outDoc = await PDFDocument.load(firstPass.bytes, { updateMetadata: false });
    expect((outDoc.context.lookup(r1) as PDFRawStream).contents).toEqual(imgBytes);

    // Re-running on an already compressed PDF cannot shrink further
    const secondPass = await compressPdf(
      firstPass.bytes,
      { mode: 'level', level: 'recommended' },
      codec
    );
    expect(secondPass.recompressedCount).toBe(0);
    expect(secondPass.notice).toContain('already well optimised');
    expect(secondPass.bytes).toEqual(firstPass.bytes);
  });

  it('runs target-size ladder efficiently (decoding once), stops at first fit, and reports if target unreachable', async () => {
    const doc = await PDFDocument.create();
    const imgBytes = makeFillBytes(80_000, 4);
    const r1 = registerImageStream(doc, imgBytes, {});
    const page = doc.addPage([600, 800]);
    page.node.set(
      PDFName.of('Resources'),
      doc.context.obj({
        XObject: { Im1: r1 },
        ExtGState: PDFArray.withContext(doc.context),
      })
    );
    const srcBytes = await doc.save();

    // Return ~60 KB at q=0.85, ~40 KB at q=0.7, ~20 KB at q=0.6
    const codec = createFakeCodec((q) => Math.round(q * 70_000));
    const fitRes = await compressPdf(
      srcBytes,
      { mode: 'target', targetKB: 50 },
      codec
    );

    expect(codec.decodeCount).toBe(1);
    expect(codec.maxAlive).toBe(1);
    expect(fitRes.compressedBytes).toBeLessThanOrEqual(50_000);
    expect(fitRes.notice).toBeUndefined();

    // Quick exit when file is already under target
    const quickRes = await compressPdf(
      srcBytes,
      { mode: 'target', targetKB: 500 },
      codec
    );
    expect(quickRes.notice).toContain('Already under 500 KB');
    expect(quickRes.bytes).toEqual(srcBytes);

    // Unreachable 1 KB target -> exhausts ladder cleanly with updated message
    const tinyTargetRes = await compressPdf(
      srcBytes,
      { mode: 'target', targetKB: 1 },
      codec
    );
    expect(tinyTargetRes.notice).toContain("Couldn't get under 1 KB");
    expect(tinyTargetRes.notice).toContain('split the PDF and compress the parts separately');
    expect(tinyTargetRes.compressedBytes).toBeLessThan(srcBytes.length);
  });

  it('keeps at most 1 decoded image alive in memory across multiple images in both modes', async () => {
    const doc = await PDFDocument.create();
    const refs = [1, 2, 3, 4].map((seed) =>
      registerImageStream(doc, makeFillBytes(30_000, seed), {})
    );
    const page = doc.addPage([600, 800]);
    page.node.set(
      PDFName.of('Resources'),
      doc.context.obj({
        XObject: { I1: refs[0], I2: refs[1], I3: refs[2], I4: refs[3] },
      })
    );
    const srcBytes = await doc.save();

    const levelCodec = createFakeCodec(() => 4_000);
    await compressPdf(srcBytes, { mode: 'level', level: 'recommended' }, levelCodec);
    expect(levelCodec.decodeCount).toBe(4);
    expect(levelCodec.maxAlive).toBe(1);

    const targetCodec = createFakeCodec((q) => Math.round(q * 6_000));
    await compressPdf(srcBytes, { mode: 'target', targetKB: 25 }, targetCodec);
    expect(targetCodec.decodeCount).toBe(4);
    expect(targetCodec.maxAlive).toBe(1);
  });

  it('decodes [/ASCII85Decode /DCTDecode] chains, skips outer Predictors, and skips colour-key /Mask arrays while keeping stencil /Mask streams', async () => {
    const doc = await PDFDocument.create();

    const rawJpg = makeFillBytes(20_000, 5);
    const a85Jpg = encodeAscii85Simple(rawJpg);
    const rChain = registerImageStream(doc, a85Jpg, {
      Filter: ['ASCII85Decode', 'DCTDecode'],
    });

    const outerPredBytes = zlibSync(makeFillBytes(15_000, 6));
    const rBadOuterPred = registerImageStream(doc, outerPredBytes, {
      Filter: ['FlateDecode', 'DCTDecode'],
      DecodeParms: [{ Predictor: 15 }, null],
    });

    const colourKeyBytes = makeFillBytes(20_000, 7);
    const rColourKey = registerImageStream(doc, colourKeyBytes, {
      Mask: [250, 255, 250, 255, 250, 255],
    });

    const stencilMaskBytes = makeFillBytes(5_000, 8);
    const rStencilMask = registerImageStream(doc, stencilMaskBytes, {
      ImageMask: true,
      ColorSpace: 'DeviceGray',
    });
    const rWithStencil = registerImageStream(doc, makeFillBytes(25_000, 9), {
      Mask: rStencilMask,
    });

    const page = doc.addPage([600, 800]);
    page.node.set(
      PDFName.of('Resources'),
      doc.context.obj({
        XObject: {
          Chain: rChain,
          Pred: rBadOuterPred,
          CK: rColourKey,
          St: rWithStencil,
        },
      })
    );
    const srcBytes = await doc.save();

    let lastDecodedInputLength = 0;
    const codec = createFakeCodec(() => 2_500);
    const wrappedCodec: ImageCodec = {
      ...codec,
      async decodeJpeg(bytes, gray) {
        lastDecodedInputLength = bytes.length;
        return codec.decodeJpeg(bytes, gray);
      },
    };

    const res = await compressPdf(
      srcBytes,
      { mode: 'level', level: 'recommended' },
      wrappedCodec
    );

    expect(res.recompressedCount).toBe(2);
    expect(res.skipReasons['colour-key transparency']).toBe(1);
    expect(res.skipReasons['unsupported filter chain']).toBe(1);
    expect(res.skipReasons['ImageMask']).toBe(1);
    expect(lastDecodedInputLength).toBeGreaterThan(0);

    const outDoc = await PDFDocument.load(res.bytes, { updateMetadata: false });
    const outChain = outDoc.context.lookup(rChain) as PDFRawStream;
    expect(outChain.contents.length).toBe(2_500);
    expect(outChain.dict.get(PDFName.of('Filter'))).toEqual(PDFName.of('DCTDecode'));
    expect(outChain.dict.get(PDFName.of('DecodeParms'))).toBeUndefined();

    expect((outDoc.context.lookup(rBadOuterPred) as PDFRawStream).contents).toEqual(
      outerPredBytes
    );
    expect((outDoc.context.lookup(rColourKey) as PDFRawStream).contents).toEqual(
      colourKeyBytes
    );
    const outStencilParent = outDoc.context.lookup(rWithStencil) as PDFRawStream;
    expect(outStencilParent.contents.length).toBe(2_500);
    expect(outStencilParent.dict.get(PDFName.of('Mask'))).toEqual(rStencilMask);
  });
});
