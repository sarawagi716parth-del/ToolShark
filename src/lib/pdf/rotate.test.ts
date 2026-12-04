import { degrees, PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { normalizeRotation, rotatePdfPages } from './rotate';

describe('normalizeRotation', () => {
  it('normalizes negative, multiple, and zero angles to 0/90/180/270', () => {
    expect(normalizeRotation(-90)).toBe(270);
    expect(normalizeRotation(450)).toBe(90);
    expect(normalizeRotation(360)).toBe(0);
    expect(normalizeRotation(0)).toBe(0);
    expect(normalizeRotation(-180)).toBe(180);
    expect(() => normalizeRotation(Number.NaN)).toThrow();
  });
});

describe('rotatePdfPages', () => {
  it('adds rotation to existing page rotation and leaves unselected pages untouched', async () => {
    const doc = await PDFDocument.create();
    const p1 = doc.addPage([400, 600]);
    const p2 = doc.addPage([400, 600]);
    const p3 = doc.addPage([400, 600]);
    const p4 = doc.addPage([400, 600]);
    p2.setRotation(degrees(90));
    p4.setRotation(degrees(180));
    void p1;
    void p3;

    const srcBytes = await doc.save();
    // Rotate page 2 right (+90 -> 180) and page 3 right (+90 -> 90); leave pages 1 and 4 unchanged
    const rotatedBytes = await rotatePdfPages(srcBytes, [0, 90, 90, 0]);
    const outDoc = await PDFDocument.load(rotatedBytes);

    expect(outDoc.getPage(0).getRotation().angle).toBe(0);
    expect(outDoc.getPage(1).getRotation().angle).toBe(180);
    expect(outDoc.getPage(2).getRotation().angle).toBe(90);
    expect(outDoc.getPage(3).getRotation().angle).toBe(180);
  });
});
