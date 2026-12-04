export type PageRangeResult = { pages: number[] } | { error: string };
export type PageRangeGroupsResult = number[][] | { error: string };

function validateTotalPages(totalPages: number): string | null {
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    return 'The PDF must have at least 1 page.';
  }
  return null;
}

function buildPageList(start: number, end: number, step = 1): number[] {
  const result: number[] = [];
  for (let p = start; p <= end; p += step) {
    result.push(p);
  }
  return result;
}

function parsePageNumber(raw: string, totalPages: number): { page: number } | { error: string } {
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 0) {
    return { error: `Could not understand "${raw}".` };
  }
  if (page === 0) {
    return { error: 'Page numbers start at 1 (page 0 does not exist).' };
  }
  if (page > totalPages) {
    return {
      error: `Page ${page} doesn't exist, this PDF has ${totalPages} ${
        totalPages === 1 ? 'page' : 'pages'
      }.`,
    };
  }
  return { page };
}

function parseSingleItem(rawItem: string, totalPages: number): PageRangeResult {
  const item = rawItem.trim();
  if (!item) {
    return { error: 'Remove extra commas or empty page items.' };
  }

  const lower = item.toLowerCase();
  if (lower === 'all') {
    return { pages: buildPageList(1, totalPages) };
  }
  if (lower === 'odd') {
    return { pages: buildPageList(1, totalPages, 2) };
  }
  if (lower === 'even') {
    if (totalPages < 2) {
      return {
        error: `There are no even pages because this PDF only has ${totalPages} page.`,
      };
    }
    return { pages: buildPageList(2, totalPages, 2) };
  }

  const rangeMatch = /^(\d+)\s*-\s*(\d*)$/.exec(item);
  if (rangeMatch) {
    const startParsed = parsePageNumber(rangeMatch[1], totalPages);
    if ('error' in startParsed) return startParsed;

    if (rangeMatch[2] === '') {
      return { pages: buildPageList(startParsed.page, totalPages) };
    }

    const endParsed = parsePageNumber(rangeMatch[2], totalPages);
    if ('error' in endParsed) return endParsed;

    if (startParsed.page > endParsed.page) {
      return {
        error: `Write ranges low to high, like ${endParsed.page}-${startParsed.page}.`,
      };
    }

    return { pages: buildPageList(startParsed.page, endParsed.page) };
  }

  if (/^\d+$/.test(item)) {
    const single = parsePageNumber(item, totalPages);
    if ('error' in single) return single;
    return { pages: [single.page] };
  }

  return {
    error: `Could not understand "${item}". Use formats like 1-3, 5, 8-, all, odd, or even.`,
  };
}

/**
 * Parses comma-separated 1-based page numbers, ranges (1-3, 8-), and keywords
 * (all, odd, even) into a deduplicated ordered array of page numbers.
 */
export function parsePageRanges(input: string, totalPages: number): PageRangeResult {
  const totalError = validateTotalPages(totalPages);
  if (totalError) return { error: totalError };

  const trimmed = input.trim();
  if (!trimmed) {
    return { error: 'Enter at least one page number or range (for example 1-3, 5).' };
  }

  const parts = trimmed.split(',');
  const pages: number[] = [];
  const seen = new Set<number>();

  for (const part of parts) {
    const parsed = parseSingleItem(part, totalPages);
    if ('error' in parsed) return parsed;
    for (const p of parsed.pages) {
      if (!seen.has(p)) {
        seen.add(p);
        pages.push(p);
      }
    }
  }

  return { pages };
}

/**
 * Parses comma-separated page items into separate groups (one PDF per group).
 */
export function parseRangeGroups(
  input: string,
  totalPages: number
): PageRangeGroupsResult {
  const totalError = validateTotalPages(totalPages);
  if (totalError) return { error: totalError };

  const trimmed = input.trim();
  if (!trimmed) {
    return { error: 'Enter at least one page range (for example 1-3, 4-6).' };
  }

  const parts = trimmed.split(',');
  const groups: number[][] = [];

  for (const part of parts) {
    const parsed = parseSingleItem(part, totalPages);
    if ('error' in parsed) return parsed;
    groups.push(parsed.pages);
  }

  return groups;
}

/**
 * Compacts sorted/selected 1-based pages into a concise range string (e.g. "1-3, 5").
 */
export function formatPageSelection(pages: number[]): string {
  const unique = Array.from(new Set(pages.filter((p) => Number.isInteger(p) && p >= 1))).sort(
    (a, b) => a - b
  );
  if (unique.length === 0) return '';

  const chunks: string[] = [];
  let start = unique[0];
  let end = unique[0];

  for (let i = 1; i < unique.length; i += 1) {
    if (unique[i] === end + 1) {
      end = unique[i];
    } else {
      chunks.push(start === end ? String(start) : `${start}-${end}`);
      start = unique[i];
      end = unique[i];
    }
  }
  chunks.push(start === end ? String(start) : `${start}-${end}`);
  return chunks.join(', ');
}
