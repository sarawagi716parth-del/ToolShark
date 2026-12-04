import { describe, expect, it } from 'vitest';
import { computeTextDiff } from './text-diff-checker';

describe('text-diff-checker', () => {
  it('computes line diffs and respects ignoreCase and identical comparison', () => {
    const diff = computeTextDiff('a\nb\nc', 'a\nB\nc', {
      granularity: 'lines',
    });
    expect(diff.timedOut).toBe(false);
    expect(diff.identical).toBe(false);
    expect(diff.removedCount).toBe(1);
    expect(diff.addedCount).toBe(1);

    const caseInsensitive = computeTextDiff('a\nb\nc', 'a\nB\nc', {
      granularity: 'lines',
      ignoreCase: true,
    });
    expect(caseInsensitive.identical).toBe(true);
    expect(caseInsensitive.addedCount).toBe(0);
    expect(caseInsensitive.removedCount).toBe(0);

    const identical = computeTextDiff('hello\nworld', 'hello\nworld');
    expect(identical.identical).toBe(true);
  });

  it('supports word and character granularities and ignores whitespace when requested', () => {
    const ws = computeTextDiff('  hello  \n', 'hello\n', {
      granularity: 'lines',
      ignoreWhitespace: true,
    });
    expect(ws.identical).toBe(true);

    const chars = computeTextDiff('cat', 'cut', { granularity: 'chars' });
    expect(chars.removedCount).toBe(1);
    expect(chars.addedCount).toBe(1);

    const words = computeTextDiff('hello world', 'hello ToolShark', {
      granularity: 'words',
    });
    expect(words.identical).toBe(false);
    expect(words.addedCount).toBeGreaterThan(0);
  });
});
