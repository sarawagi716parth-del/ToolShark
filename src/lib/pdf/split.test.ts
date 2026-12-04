import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { parseRangeGroups } from './pageRanges';
import {
  buildEveryNGroups,
  buildSinglePageGroups,
  extractPagesToPdf,
  formatExtractFilename,
  splitPdfByGroups,
} from './split';

async function buildWidthPdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle('Split Source');
  for (let i = 1; i <= pageCount; i += 1) {
    doc.addPage([300 + i, 400]);
  }
  return doc.save();
}

async function getWidths(bytes: Uint8Array): Promise<number[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((p) => p.getWidth());
}

describe('split PDF helpers', () => {
  it('extracts specific pages in requested order and keeps document Title', async () => {
    const src = await buildWidthPdf(6);
    const out = await extractPagesToPdf(src, [1, 2, 3, 5]);
    expect(await getWidths(out)).toEqual([301, 302, 303, 305]);

    const doc = await PDFDocument.load(out, { updateMetadata: false });
    expect(doc.getTitle()).toBe('Split Source');
    expect(doc.getProducer()).toBe('ToolShark');
  });

  it('splits by range groups into separate PDFs', async () => {
    const src = await buildWidthPdf(8);
    const groups = parseRangeGroups('1-3, 4-6, 7-', 8);
    expect(Array.isArray(groups)).toBe(true);
    if (!Array.isArray(groups)) return;

    const files = await splitPdfByGroups(src, groups);
    expect(files).toHaveLength(3);
    expect(await getWidths(files[0])).toEqual([301, 302, 303]);
    expect(await getWidths(files[1])).toEqual([304, 305, 306]);
    expect(await getWidths(files[2])).toEqual([307, 308]);
  });

  it('builds every-N and single-page groups cleanly', async () => {
    const groups = buildEveryNGroups(10, 3);
    expect(groups.map((g) => g.length)).toEqual([3, 3, 3, 1]);

    const src = await buildWidthPdf(10);
    const parts = await splitPdfByGroups(src, groups);
    expect(parts).toHaveLength(4);
    expect(await getWidths(parts[0])).toEqual([301, 302, 303]);
    expect(await getWidths(parts[3])).toEqual([310]);

    const singles = buildSinglePageGroups(4);
    expect(singles).toEqual([[1], [2], [3], [4]]);
    const singleFiles = await splitPdfByGroups(await buildWidthPdf(4), singles);
    expect(singleFiles).toHaveLength(4);
    expect(await getWidths(singleFiles[2])).toEqual([303]);
  });

  it('formats extract filenames and checks errors', async () => {
    expect(formatExtractFilename('report.pdf', '1-3, 5')).toBe('report-pages-1-3_5.pdf');
    expect(
      formatExtractFilename(
        'very-long-quarterly-financial-report-2026.pdf',
        '1-3, 5, 7-9, 11-15'
      )
    ).toBe('very-long-quarterly-financial-report-2026-extracted.pdf');
    expect(() => buildEveryNGroups(5, 0)).toThrow();
    await expect(extractPagesToPdf(await buildWidthPdf(2), [])).rejects.toThrow();
    await expect(extractPagesToPdf(await buildWidthPdf(2), [3])).rejects.toThrow();
  });
});
