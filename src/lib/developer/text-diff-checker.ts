import {
  diffArrays,
  diffChars,
  diffLines,
  diffWords,
  diffWordsWithSpace,
  type Change,
} from 'diff';

export type DiffGranularity = 'lines' | 'words' | 'chars';

export interface TextDiffOptions {
  granularity?: DiffGranularity;
  ignoreWhitespace?: boolean;
  ignoreCase?: boolean;
  timeoutMs?: number;
}

export interface TextDiffResult {
  timedOut: boolean;
  identical: boolean;
  addedCount: number;
  removedCount: number;
  changes: Change[];
}

function splitLinesPreservingEnd(text: string): string[] {
  if (text === '') return [];
  const matches = text.match(/[^\r\n]*(?:\r?\n|$)/g);
  if (!matches) return [];
  if (matches[matches.length - 1] === '') {
    matches.pop();
  }
  return matches;
}

function normalizeLine(
  line: string,
  ignoreWhitespace: boolean,
  ignoreCase: boolean
): string {
  let out = ignoreWhitespace ? line.replace(/\r?\n$/, '').trim() : line;
  if (ignoreCase) {
    out = out.toLowerCase();
  }
  return out;
}

function countSegmentUnits(
  change: Change,
  granularity: DiffGranularity
): number {
  if (typeof change.count === 'number' && change.count > 0) {
    return change.count;
  }
  if (granularity === 'lines') {
    return splitLinesPreservingEnd(change.value).length;
  }
  return change.value.length;
}

/**
 * Computes text diff at line, word, or character granularity with a 5s timeout guard.
 */
export function computeTextDiff(
  original: string,
  changed: string,
  options: TextDiffOptions = {}
): TextDiffResult {
  const granularity = options.granularity ?? 'lines';
  const ignoreWhitespace = options.ignoreWhitespace ?? false;
  const ignoreCase = options.ignoreCase ?? false;
  const timeout = options.timeoutMs ?? 5000;

  let changes: Change[] | undefined;

  if (granularity === 'lines') {
    if (!ignoreCase) {
      changes = diffLines(original, changed, {
        ignoreWhitespace,
        timeout,
      });
    } else {
      const left = splitLinesPreservingEnd(original);
      const right = splitLinesPreservingEnd(changed);
      const arrayChanges = diffArrays(left, right, {
        timeout,
        comparator: (a, b) =>
          normalizeLine(a, ignoreWhitespace, true) ===
          normalizeLine(b, ignoreWhitespace, true),
      });
      changes = arrayChanges?.map((part) => ({
        value: part.value.join(''),
        added: part.added,
        removed: part.removed,
        count: part.count,
      }));
    }
  } else if (granularity === 'words') {
    if (ignoreWhitespace) {
      changes = diffWords(original, changed, { ignoreCase, timeout });
    } else if (!ignoreCase) {
      changes = diffWordsWithSpace(original, changed, { timeout });
    } else {
      const tokenize = (s: string) =>
        s.match(/\S+|\s+/g) ?? ([] as string[]);
      const arrayChanges = diffArrays(tokenize(original), tokenize(changed), {
        timeout,
        comparator: (a, b) => a.toLowerCase() === b.toLowerCase(),
      });
      changes = arrayChanges?.map((part) => ({
        value: part.value.join(''),
        added: part.added,
        removed: part.removed,
        count: part.count,
      }));
    }
  } else {
    const leftText = ignoreWhitespace
      ? original.replace(/\s+/g, '')
      : original;
    const rightText = ignoreWhitespace
      ? changed.replace(/\s+/g, '')
      : changed;
    changes = diffChars(leftText, rightText, { ignoreCase, timeout });
  }

  if (!changes) {
    return {
      timedOut: true,
      identical: false,
      addedCount: 0,
      removedCount: 0,
      changes: [],
    };
  }

  let addedCount = 0;
  let removedCount = 0;
  let hasDiff = false;
  for (const part of changes) {
    if (part.added) {
      hasDiff = true;
      addedCount += countSegmentUnits(part, granularity);
    } else if (part.removed) {
      hasDiff = true;
      removedCount += countSegmentUnits(part, granularity);
    }
  }

  return {
    timedOut: false,
    identical: !hasDiff,
    addedCount,
    removedCount,
    changes,
  };
}
