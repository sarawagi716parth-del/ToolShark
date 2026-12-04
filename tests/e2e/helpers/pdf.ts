// @ts-expect-error -- Playwright runs in Node; repo omits @types/node intentionally
import { createHash as createHashMod } from 'node:crypto';
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFStream,
} from 'pdf-lib';

const createHash = createHashMod as (alg: string) => {
  update(data: Uint8Array): { digest(enc: 'hex'): string };
};

export interface ImageXObjectInfo {
  page: number;
  name: string;
  width: number;
  height: number;
  filter: string;
  hasSMask: boolean;
  hasMaskArray: boolean;
  sha256: string;
}

export interface EmbeddedImageStream {
  page: number;
  name: string;
  filter: string;
  bytes: Uint8Array;
}

function toLatin1(bytes: Uint8Array): string {
  let out = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return out;
}

export function containsText(bytes: Uint8Array, text: string): boolean {
  return toLatin1(bytes).includes(text);
}

export async function pageCount(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}

export async function pageSizes(
  bytes: Uint8Array
): Promise<Array<{ width: number; height: number }>> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((page) => {
    const { width, height } = page.getSize();
    return { width, height };
  });
}

export async function rotations(bytes: Uint8Array): Promise<number[]> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((page) => page.getRotation().angle);
}

function readNumber(doc: PDFDocument, dict: PDFDict, key: string): number {
  const val = dict.lookup(PDFName.of(key));
  if (val instanceof PDFNumber) {
    return val.asNumber();
  }
  const resolved = dict.get(PDFName.of(key));
  if (resolved) {
    const looked = doc.context.lookup(resolved);
    if (looked instanceof PDFNumber) {
      return looked.asNumber();
    }
  }
  return 0;
}

function readFilter(doc: PDFDocument, dict: PDFDict): string {
  const raw = dict.get(PDFName.of('Filter'));
  if (!raw) return '';
  const looked = doc.context.lookup(raw);
  if (looked instanceof PDFName) {
    return looked.toString();
  }
  if (looked instanceof PDFArray) {
    const parts: string[] = [];
    for (let i = 0; i < looked.size(); i += 1) {
      parts.push(doc.context.lookup(looked.get(i))?.toString() ?? '');
    }
    return `[${parts.join(' ')}]`;
  }
  return looked?.toString() ?? '';
}

function collectFromResources(
  doc: PDFDocument,
  pageNumber: number,
  resources: PDFDict | undefined,
  out: Array<{ info: ImageXObjectInfo; bytes: Uint8Array }>,
  visitedForms: Set<string>
): void {
  if (!resources) return;
  const xObjEntry = resources.lookup(PDFName.of('XObject'));
  if (!(xObjEntry instanceof PDFDict)) return;

  for (const [key, ref] of xObjEntry.entries()) {
    const obj = doc.context.lookup(ref);
    if (!(obj instanceof PDFStream || obj instanceof PDFRawStream)) {
      continue;
    }

    const subtype = obj.dict.lookup(PDFName.of('Subtype'));
    if (subtype === PDFName.of('Image')) {
      const contents = obj.getContents();
      const sha256 = createHash('sha256').update(contents).digest('hex');
      const maskVal = obj.dict.lookup(PDFName.of('Mask'));

      out.push({
        info: {
          page: pageNumber,
          name: key.toString(),
          width: readNumber(doc, obj.dict, 'Width'),
          height: readNumber(doc, obj.dict, 'Height'),
          filter: readFilter(doc, obj.dict),
          hasSMask: Boolean(obj.dict.get(PDFName.of('SMask'))),
          hasMaskArray: maskVal instanceof PDFArray,
          sha256,
        },
        bytes: new Uint8Array(contents),
      });
    } else if (subtype === PDFName.of('Form')) {
      const refTag = ref.toString();
      if (visitedForms.has(refTag)) continue;
      visitedForms.add(refTag);
      const formRes = obj.dict.lookup(PDFName.of('Resources'));
      if (formRes instanceof PDFDict) {
        collectFromResources(doc, pageNumber, formRes, out, visitedForms);
      }
    }
  }
}

export async function imageXObjects(
  bytes: Uint8Array
): Promise<ImageXObjectInfo[]> {
  const doc = await PDFDocument.load(bytes);
  const results: Array<{ info: ImageXObjectInfo; bytes: Uint8Array }> = [];

  const pages = doc.getPages();
  for (let i = 0; i < pages.length; i += 1) {
    const visitedForms = new Set<string>();
    collectFromResources(
      doc,
      i + 1,
      pages[i].node.Resources(),
      results,
      visitedForms
    );
  }

  return results.map((entry) => entry.info);
}

export async function embeddedImageStreams(
  bytes: Uint8Array
): Promise<EmbeddedImageStream[]> {
  const doc = await PDFDocument.load(bytes);
  const results: Array<{ info: ImageXObjectInfo; bytes: Uint8Array }> = [];

  const pages = doc.getPages();
  for (let i = 0; i < pages.length; i += 1) {
    const visitedForms = new Set<string>();
    collectFromResources(
      doc,
      i + 1,
      pages[i].node.Resources(),
      results,
      visitedForms
    );
  }

  return results.map((entry) => ({
    page: entry.info.page,
    name: entry.info.name,
    filter: entry.info.filter,
    bytes: entry.bytes,
  }));
}
