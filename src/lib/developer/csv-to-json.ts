import Papa from 'papaparse';

export type CsvDelimiterOption = 'auto' | ',' | ';' | '\t' | '|';

export interface CsvToJsonOptions {
  firstRowIsHeader?: boolean;
  delimiter?: CsvDelimiterOption;
  convertTypes?: boolean;
}

export interface JsonToCsvOptions {
  protectFormulas?: boolean;
  addBom?: boolean;
}

const STRICT_JSON_NUMBER_RE = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;
const SAFE_MAX_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const SAFE_MIN_BIGINT = -SAFE_MAX_BIGINT;

/**
 * Converts a single CSV cell into boolean or safe finite number only when
 * unambiguous (never alters leading-zero strings or >MAX_SAFE_INTEGER integers).
 */
export function coerceCsvValue(raw: string): string | number | boolean {
  if (raw === '') return '';

  const lower = raw.toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false') return false;

  if (STRICT_JSON_NUMBER_RE.test(raw)) {
    if (!/[.eE]/.test(raw)) {
      const big = BigInt(raw);
      if (big > SAFE_MAX_BIGINT || big < SAFE_MIN_BIGINT) {
        return raw;
      }
    }
    const num = Number(raw);
    if (Number.isFinite(num)) {
      return num;
    }
  }

  return raw;
}

/**
 * Converts CSV/TSV text to formatted JSON string.
 */
export function csvToJson(
  csvInput: string,
  options: CsvToJsonOptions = {}
): { json: string; rowCount: number } {
  const firstRowIsHeader = options.firstRowIsHeader ?? true;
  const delimiter = options.delimiter ?? 'auto';
  const convertTypes = options.convertTypes ?? true;

  if (csvInput.trim() === '') {
    return { json: '[]', rowCount: 0 };
  }

  const parsed = Papa.parse<string[]>(csvInput, {
    header: false,
    delimiter: delimiter === 'auto' ? '' : delimiter,
    delimitersToGuess: [',', ';', '\t', '|'],
    skipEmptyLines: 'greedy',
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(parsed.errors[0].message);
  }

  const rows = parsed.data;
  if (rows.length === 0) {
    return { json: '[]', rowCount: 0 };
  }

  const mapCell = (cell: string): string | number | boolean =>
    convertTypes ? coerceCsvValue(cell) : cell;

  if (!firstRowIsHeader) {
    const out = rows.map((row) => row.map((cell) => mapCell(cell ?? '')));
    return {
      json: JSON.stringify(out, null, 2),
      rowCount: out.length,
    };
  }

  const headers = rows[0].map((h, idx) => (h !== '' ? h : `column_${idx + 1}`));
  const dataRows = rows.slice(1);
  const objects = dataRows.map((row) => {
    const record: Record<string, string | number | boolean> = {};
    for (let c = 0; c < headers.length; c += 1) {
      record[headers[c]] = mapCell(row[c] ?? '');
    }
    return record;
  });

  return {
    json: JSON.stringify(objects, null, 2),
    rowCount: objects.length,
  };
}

function escapeFormulaCell(value: string): string {
  if (/^[=+\-@\t\r]/.test(value)) {
    return `'${value}`;
  }
  return value;
}

function serializeCsvCell(
  value: unknown,
  protectFormulas: boolean
): string | number | boolean {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  const text =
    typeof value === 'string' ? value : JSON.stringify(value);
  return protectFormulas ? escapeFormulaCell(text) : text;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

/**
 * Converts JSON (array of objects, single object, or array of arrays) to CSV.
 */
export function jsonToCsv(
  jsonInput: string,
  options: JsonToCsvOptions = {}
): { csv: string; rowCount: number } {
  const protectFormulas = options.protectFormulas ?? true;
  const addBom = options.addBom ?? false;

  if (jsonInput.trim() === '') {
    return { csv: '', rowCount: 0 };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonInput);
  } catch (err) {
    throw new Error(
      err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON input.'
    );
  }

  let csv = '';
  let rowCount = 0;

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return { csv: addBom ? '\uFEFF' : '', rowCount: 0 };
    }

    if (parsed.every((item) => Array.isArray(item))) {
      const matrix = (parsed as unknown[][]).map((row) =>
        row.map((cell) => serializeCsvCell(cell, protectFormulas))
      );
      csv = Papa.unparse(matrix, { newline: '\r\n' });
      rowCount = matrix.length;
    } else if (parsed.every((item) => isPlainObject(item))) {
      const objects = parsed as Record<string, unknown>[];
      const columns: string[] = [];
      const seen = new Set<string>();
      for (const obj of objects) {
        for (const key of Object.keys(obj)) {
          if (!seen.has(key)) {
            seen.add(key);
            columns.push(key);
          }
        }
      }

      const data = objects.map((obj) =>
        columns.map((col) =>
          Object.prototype.hasOwnProperty.call(obj, col)
            ? serializeCsvCell(obj[col], protectFormulas)
            : ''
        )
      );
      csv = Papa.unparse({ fields: columns, data }, { newline: '\r\n' });
      rowCount = objects.length;
    } else {
      throw new Error(
        'JSON array must contain either all objects or all nested arrays.'
      );
    }
  } else if (isPlainObject(parsed)) {
    const columns = Object.keys(parsed);
    const row = columns.map((col) =>
      serializeCsvCell(parsed[col], protectFormulas)
    );
    csv = Papa.unparse({ fields: columns, data: [row] }, { newline: '\r\n' });
    rowCount = 1;
  } else {
    throw new Error(
      'JSON must be an array of objects, a single object, or an array of arrays.'
    );
  }

  return {
    csv: addBom ? `\uFEFF${csv}` : csv,
    rowCount,
  };
}
