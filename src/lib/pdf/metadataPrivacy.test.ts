import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { compressPdf } from './compress/compressPdf';
import type { DecodedRasterImage, EncodedJpegResult, ImageCodec } from './compress/types';
import { buildPdfFromImages } from './imagesToPdf';
import { mergePdfs } from './merge';
import { rotatePdfPages } from './rotate';
import { applySignaturesToPdf } from './sign/signPdf';
import { extractPagesToPdf, splitPdfByGroups } from './split';

const MINIMAL_1X1_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41,
  0x54, 0x08, 0xd7, 0x63, 0xf8, 0xff, 0xff, 0x3f,
  0x00, 0x05, 0xfe, 0x02, 0xfe, 0xdc, 0xcc, 0x59,
  0xe7, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
  0x44, 0xae, 0x42, 0x60, 0x82,
]);

async function buildSecretPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle('Quarterly Metrics');
  doc.setAuthor('Jane Secret');
  doc.setSubject('Internal Confidential');
  doc.setKeywords(['Jane Secret', 'private']);
  doc.setCreator('SecretTool 9');
  doc.setProducer('SecretTool 9');

  const bigImg = new Uint8Array(20_000);
  bigImg.fill(0x5a);
  const imgDict = doc.context.obj({
    Type: 'XObject',
    Subtype: 'Image',
    Width: 400,
    Height: 300,
    BitsPerComponent: 8,
    Filter: 'DCTDecode',
    ColorSpace: 'DeviceRGB',
    Length: bigImg.length,
  });
  const imgRef = doc.context.register(PDFRawStream.of(imgDict, bigImg));

  const p1 = doc.addPage([600, 800]);
  p1.drawText('Public body page 1');
  p1.node.set(PDFName.of('Resources'), doc.context.obj({ XObject: { Im1: imgRef } }));
  const p2 = doc.addPage([600, 800]);
  p2.drawText('Public body page 2');

  const xmp =
    '<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>' +
    '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
    '<rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/">' +
    '<dc:creator><rdf:Seq><rdf:li>Jane Secret</rdf:li></rdf:Seq></dc:creator>' +
    '<xmp:CreatorTool>SecretTool 9</xmp:CreatorTool>' +
    '</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>';

  const xmpBytes = new TextEncoder().encode(xmp);
  const xmpStream = PDFRawStream.of(
    doc.context.obj({
      Type: 'Metadata',
      Subtype: 'XML',
      Length: xmpBytes.length,
    }),
    xmpBytes
  );
  const xmpRef = doc.context.register(xmpStream);
  doc.catalog.set(PDFName.of('Metadata'), xmpRef);

  return doc.save({ useObjectStreams: false });
}

const fakeCodec: ImageCodec = {
  async decodeJpeg(_bytes, gray): Promise<DecodedRasterImage> {
    return { width: 400, height: 300, gray, dispose() {} };
  },
  async decodeRgba(_rgba, width, height, gray): Promise<DecodedRasterImage> {
    return { width, height, gray, dispose() {} };
  },
  async encodeJpeg(_img, maxDim): Promise<EncodedJpegResult> {
    const bytes = new Uint8Array(2_000);
    bytes.fill(0x11);
    return { bytes, width: Math.min(400, maxDim), height: 300, components: 3 };
  },
};

function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return out;
}

function assertCleanBytes(bytes: Uint8Array, label: string) {
  const text = bytesToLatin1(bytes);
  expect(text, `${label} leaked Jane Secret`).not.toContain('Jane Secret');
  expect(text, `${label} leaked SecretTool`).not.toContain('SecretTool');
}

describe('metadata privacy across all PDF operations', () => {
  it('strips both Info dictionary and catalog XMP /Metadata from all PDF outputs', async () => {
    const secretPdf = await buildSecretPdf();
    const rawSecret = bytesToLatin1(secretPdf);
    expect(rawSecret).toContain('Jane Secret');
    expect(rawSecret).toContain('SecretTool 9');

    assertCleanBytes(await mergePdfs([secretPdf, secretPdf]), 'merge');
    assertCleanBytes(await extractPagesToPdf(secretPdf, [1]), 'extract');
    const splits = await splitPdfByGroups(secretPdf, [[1], [2]]);
    splits.forEach((s, idx) => assertCleanBytes(s, `split-${idx}`));
    assertCleanBytes(await rotatePdfPages(secretPdf, [90, 0]), 'rotate');
    assertCleanBytes(
      await buildPdfFromImages([{ kind: 'png', bytes: MINIMAL_1X1_PNG }], {
        pageSize: 'a4',
        orientation: 'auto',
        margin: 'small',
      }),
      'imagesToPdf'
    );
    assertCleanBytes(
      await applySignaturesToPdf(secretPdf, {
        images: [MINIMAL_1X1_PNG],
        signatures: [
          {
            id: 's1',
            pageNumber: 1,
            imageIndex: 0,
            screenRect: { x: 40, y: 40, width: 100, height: 40 },
            renderScale: 1,
          },
        ],
        dates: [],
      }),
      'sign'
    );
    const compLevel = await compressPdf(
      secretPdf,
      { mode: 'level', level: 'recommended' },
      fakeCodec
    );
    assertCleanBytes(compLevel.bytes, 'compress-level');

    const compTarget = await compressPdf(
      secretPdf,
      { mode: 'target', targetKB: 10 },
      fakeCodec
    );
    assertCleanBytes(compTarget.bytes, 'compress-target');
  });
});
