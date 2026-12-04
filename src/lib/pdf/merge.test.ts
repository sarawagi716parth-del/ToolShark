import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { PASSWORD_PROTECTED_PDF_ERROR } from './loadPdf';
import { mergePdfs } from './merge';

async function buildWidthTaggedPdf(widths: number[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const w of widths) {
    doc.addPage([w, 400]);
  }
  return doc.save();
}

async function getPageWidths(bytes: Uint8Array): Promise<number[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((p) => p.getWidth());
}

describe('mergePdfs', () => {
  it('merges PDFs preserving page order in both forward and reversed order', async () => {
    const pdfA = await buildWidthTaggedPdf([301, 302]);
    const pdfB = await buildWidthTaggedPdf([303, 304, 305]);

    const merged = await mergePdfs([pdfA, pdfB]);
    expect(await getPageWidths(merged)).toEqual([301, 302, 303, 304, 305]);

    const reversed = await mergePdfs([pdfB, pdfA]);
    expect(await getPageWidths(reversed)).toEqual([303, 304, 305, 301, 302]);
  });

  it('strips Author/Title and sets ToolShark Producer/Creator', async () => {
    const d1 = await PDFDocument.create();
    d1.addPage([310, 400]);
    d1.setTitle('Secret Doc');
    d1.setAuthor('Alice');
    const b1 = await d1.save();

    const d2 = await PDFDocument.create();
    d2.addPage([311, 400]);
    const b2 = await d2.save();

    const merged = await mergePdfs([b1, b2]);
    const out = await PDFDocument.load(merged, { updateMetadata: false });
    expect(out.getProducer()).toBe('ToolShark');
    expect(out.getCreator()).toBe('ToolShark');
    expect(out.getAuthor()).toBeUndefined();
    expect(out.getTitle()).toBeUndefined();
  });

  it('rejects fewer than 2 files and password-protected inputs', async () => {
    const single = await buildWidthTaggedPdf([301]);
    await expect(mergePdfs([single])).rejects.toThrow('at least 2 PDF');

    const encrypted = new TextEncoder().encode(
      '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n' +
        '2 0 obj\n<< /Type /Pages /Count 0 /Kids [] >>\nendobj\n' +
        '3 0 obj\n<< /Filter /Standard /V 2 /R 3 /O (abc) /U (def) /P -4 >>\nendobj\n' +
        'xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000112 00000 n \n' +
        'trailer\n<< /Size 4 /Root 1 0 R /Encrypt 3 0 R >>\nstartxref\n190\n%%EOF'
    );
    await expect(mergePdfs([single, encrypted])).rejects.toThrow(
      PASSWORD_PROTECTED_PDF_ERROR
    );
  });
});
