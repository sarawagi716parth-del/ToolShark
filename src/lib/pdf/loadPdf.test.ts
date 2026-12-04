import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import {
  INVALID_PDF_ERROR,
  loadPdfDocument,
  PASSWORD_PROTECTED_PDF_ERROR,
  PDF_MAX_FILE_BYTES,
  PDF_MAX_TOTAL_BYTES,
  saveCleanPdf,
  validatePdfFileSizes,
} from './loadPdf';

describe('validatePdfFileSizes', () => {
  it('accepts valid sizes and rejects over-200MB files or over-500MB totals', () => {
    expect(
      validatePdfFileSizes([
        { name: 'a.pdf', size: 10 * 1024 * 1024 },
        { name: 'b.pdf', size: 20 * 1024 * 1024 },
      ])
    ).toBeNull();

    expect(
      validatePdfFileSizes([{ name: 'empty.pdf', size: 0 }])
    ).toContain('empty');

    expect(
      validatePdfFileSizes([{ name: 'huge.pdf', size: PDF_MAX_FILE_BYTES + 1 }])
    ).toContain('200 MB');

    expect(
      validatePdfFileSizes(
        [
          { name: 'p1.pdf', size: 180 * 1024 * 1024 },
          { name: 'p2.pdf', size: 180 * 1024 * 1024 },
          { name: 'p3.pdf', size: 180 * 1024 * 1024 },
        ],
        0
      )
    ).toContain('500 MB');

    expect(
      validatePdfFileSizes(
        [{ name: 'extra.pdf', size: 20 * 1024 * 1024 }],
        PDF_MAX_TOTAL_BYTES - 10 * 1024 * 1024
      )
    ).toContain('500 MB');
  });
});

describe('loadPdfDocument & saveCleanPdf', () => {
  it('loads valid PDFs and rejects invalid or empty data', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([300, 400]);
    const bytes = await doc.save();

    const loaded = await loadPdfDocument(bytes);
    expect(loaded.getPageCount()).toBe(1);

    await expect(loadPdfDocument(new Uint8Array(0))).rejects.toThrow(INVALID_PDF_ERROR);
    await expect(
      loadPdfDocument(new TextEncoder().encode('not a pdf at all'))
    ).rejects.toThrow(INVALID_PDF_ERROR);
  });

  it('detects encrypted PDFs with a clear message', async () => {
    const encryptedTrailerPdf = new TextEncoder().encode(
      '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n' +
        '2 0 obj\n<< /Type /Pages /Count 0 /Kids [] >>\nendobj\n' +
        '3 0 obj\n<< /Filter /Standard /V 2 /R 3 /O (abc) /U (def) /P -4 >>\nendobj\n' +
        'xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000112 00000 n \n' +
        'trailer\n<< /Size 4 /Root 1 0 R /Encrypt 3 0 R >>\nstartxref\n190\n%%EOF'
    );
    await expect(loadPdfDocument(encryptedTrailerPdf)).rejects.toThrow(
      PASSWORD_PROTECTED_PDF_ERROR
    );
  });

  it('sanitizes metadata and honors keepTitle option', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([400, 500]);
    doc.setTitle('Quarterly Report');
    doc.setAuthor('Private Author');
    doc.setSubject('Confidential');
    doc.setKeywords(['secret', 'gps']);
    const srcBytes = await doc.save();

    const multiDoc = await loadPdfDocument(srcBytes);
    const multiOut = await saveCleanPdf(multiDoc, { keepTitle: false });
    const reloadedMulti = await PDFDocument.load(multiOut, { updateMetadata: false });
    expect(reloadedMulti.getProducer()).toBe('ToolShark');
    expect(reloadedMulti.getCreator()).toBe('ToolShark');
    expect(reloadedMulti.getAuthor()).toBeUndefined();
    expect(reloadedMulti.getSubject()).toBeUndefined();
    expect(reloadedMulti.getKeywords()).toBeUndefined();
    expect(reloadedMulti.getTitle()).toBeUndefined();

    const singleDoc = await loadPdfDocument(srcBytes);
    const singleOut = await saveCleanPdf(singleDoc, { keepTitle: true });
    const reloadedSingle = await PDFDocument.load(singleOut, { updateMetadata: false });
    expect(reloadedSingle.getProducer()).toBe('ToolShark');
    expect(reloadedSingle.getCreator()).toBe('ToolShark');
    expect(reloadedSingle.getAuthor()).toBeUndefined();
    expect(reloadedSingle.getTitle()).toBe('Quarterly Report');
  });
});
