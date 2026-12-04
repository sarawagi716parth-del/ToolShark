import { degrees, PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { applySignaturesToPdf, formatSignatureDate } from './signPdf';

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

describe('formatSignatureDate', () => {
  it('formats dates as DD MMM YYYY', () => {
    expect(formatSignatureDate(new Date(2026, 11, 4))).toBe('04 Dec 2026');
    expect(formatSignatureDate(new Date(2026, 0, 9))).toBe('09 Jan 2026');
  });
});

describe('applySignaturesToPdf', () => {
  it('embeds signature and date across normal and rotated pages cleanly', async () => {
    const src = await PDFDocument.create();
    src.setTitle('Contract');
    src.addPage([612, 792]);
    const p2 = src.addPage([612, 792]);
    p2.setRotation(degrees(90));
    const srcBytes = await src.save();

    const outBytes = await applySignaturesToPdf(srcBytes, {
      images: [MINIMAL_1X1_PNG],
      signatures: [
        {
          id: 's1',
          pageNumber: 2,
          imageIndex: 0,
          screenRect: { x: 100, y: 100, width: 160, height: 50 },
          renderScale: 1,
        },
      ],
      dates: [
        {
          id: 'd1',
          pageNumber: 1,
          text: '04 Dec 2026',
          fontSize: 12,
          screenRect: { x: 80, y: 200, width: 100, height: 18 },
          renderScale: 1,
        },
      ],
    });

    const outDoc = await PDFDocument.load(outBytes, { updateMetadata: false });
    expect(outDoc.getPageCount()).toBe(2);
    expect(outDoc.getTitle()).toBe('Contract');
    expect(outDoc.getProducer()).toBe('ToolShark');
    expect(outDoc.getPage(1).getRotation().angle).toBe(90);
  });

  it('rejects empty placements', async () => {
    const src = await PDFDocument.create();
    src.addPage([400, 400]);
    const srcBytes = await src.save();

    await expect(
      applySignaturesToPdf(srcBytes, { images: [], signatures: [], dates: [] })
    ).rejects.toThrow('Place at least one signature or date');
  });
});
