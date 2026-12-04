import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import {
  A4_PORTRAIT_PT,
  buildPdfFromImages,
  computeImagePlacement,
  computePageDimensions,
} from './imagesToPdf';

// Minimal valid 2x1 PNG binary (2 px wide x 1 px tall RGB PNG)
function createMinimal1x1Png(): Uint8Array {
  // Valid 1x1 white PNG
  return new Uint8Array([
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
}

describe('computeImagePlacement & computePageDimensions', () => {
  it('places a 1000x500 image centered inside A4 portrait with 20pt margin', () => {
    const placement = computeImagePlacement(
      A4_PORTRAIT_PT.width,
      A4_PORTRAIT_PT.height,
      1000,
      500,
      20
    );
    expect(placement.width).toBeCloseTo(555.28, 2);
    expect(placement.height).toBeCloseTo(277.64, 2);
    expect(placement.x).toBeCloseTo(20, 2);
    expect(placement.y).toBeCloseTo(282.125, 3);
  });

  it('picks landscape automatically for wider images when orientation is auto', () => {
    expect(computePageDimensions('a4', 'auto', 1000, 500)).toEqual({
      width: A4_PORTRAIT_PT.height,
      height: A4_PORTRAIT_PT.width,
    });
    expect(computePageDimensions('a4', 'auto', 500, 1000)).toEqual({
      width: A4_PORTRAIT_PT.width,
      height: A4_PORTRAIT_PT.height,
    });
    expect(computePageDimensions('fit', 'auto', 800, 600)).toEqual({
      width: 800,
      height: 600,
    });
  });

  it('rejects invalid dimensions or margins that exceed page size', () => {
    expect(() => computeImagePlacement(100, 100, 10, 10, 50)).toThrow();
    expect(() => computeImagePlacement(100, 100, 0, 10, 10)).toThrow();
    expect(() => computePageDimensions('a4', 'auto', -1, 100)).toThrow();
  });
});

describe('buildPdfFromImages', () => {
  it('creates a PDF with stripped Author/Title and ToolShark Producer/Creator', async () => {
    const pngBytes = createMinimal1x1Png();
    const outBytes = await buildPdfFromImages(
      [{ kind: 'png', bytes: pngBytes }],
      { pageSize: 'a4', orientation: 'auto', margin: 'small' }
    );
    const doc = await PDFDocument.load(outBytes, { updateMetadata: false });
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getProducer()).toBe('ToolShark');
    expect(doc.getCreator()).toBe('ToolShark');
    expect(doc.getTitle()).toBeUndefined();
    expect(doc.getAuthor()).toBeUndefined();
  });
});
