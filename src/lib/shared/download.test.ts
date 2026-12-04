// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkSizeLimit,
  downloadBytes,
  downloadText,
  MAX_TEXT_TOOL_BYTES,
} from './download';

describe('download helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('enforces 10 MB input size limits', () => {
    expect(checkSizeLimit('hello')).toBeNull();
    expect(checkSizeLimit(MAX_TEXT_TOOL_BYTES)).toBeNull();
    expect(checkSizeLimit(MAX_TEXT_TOOL_BYTES + 1)).toMatch(/10 MB/);
    expect(checkSizeLimit(new Uint8Array(MAX_TEXT_TOOL_BYTES + 1))).toMatch(
      /10 MB/
    );
  });

  it('creates an object URL, clicks a download link, and schedules URL revocation for text and bytes', () => {
    vi.useFakeTimers();
    const clicked: string[] = [];
    const fakeLink = {
      href: '',
      download: '',
      click: () => clicked.push(fakeLink.download),
    };
    const revoked: string[] = [];
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn((u: string) => revoked.push(u));

    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.stubGlobal('document', {
      createElement: () => fakeLink,
      body: {
        appendChild: () => {},
        removeChild: () => {},
      },
    });
    vi.stubGlobal('window', { setTimeout });

    downloadText('{"ok":true}', 'sample.json', 'application/json');
    expect(clicked).toEqual(['sample.json']);

    downloadBytes(new Uint8Array([1, 2, 3]), 'data.bin');
    expect(clicked).toEqual(['sample.json', 'data.bin']);

    vi.runAllTimers();
    expect(revoked).toEqual(['blob:mock-url', 'blob:mock-url']);
    vi.useRealTimers();
  });
});
