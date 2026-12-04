import {
  JsonDepthError,
  JsonParseError,
  parseJsonTree,
  type JsonNode,
  type JsonObjectEntry,
} from './json/parse';

export type JsonIndentStyle = '2' | '4' | 'tab';
export type JsonMode = 'format' | 'minify';

export interface JsonFormatResult {
  empty: boolean;
  output: string;
  error: { message: string; line: number; column: number } | null;
  depthNotice: string | null;
}

function getIndentUnit(indent: JsonIndentStyle): string {
  if (indent === '4') return '    ';
  if (indent === 'tab') return '\t';
  return '  ';
}

function sortEntries(entries: JsonObjectEntry[]): JsonObjectEntry[] {
  return [...entries].sort((a, b) =>
    a.key < b.key ? -1 : a.key > b.key ? 1 : 0
  );
}

function serializeNode(
  node: JsonNode,
  unit: string | null,
  depth: number,
  sortKeys: boolean
): string {
  switch (node.kind) {
    case 'string':
      return node.raw;
    case 'number':
      return node.raw;
    case 'boolean':
      return node.value ? 'true' : 'false';
    case 'null':
      return 'null';
    case 'array': {
      if (node.items.length === 0) return '[]';
      const inner = node.items.map((item) =>
        serializeNode(item, unit, depth + 1, sortKeys)
      );
      if (unit === null) {
        return `[${inner.join(',')}]`;
      }
      const pad = unit.repeat(depth + 1);
      const closePad = unit.repeat(depth);
      return `[\n${inner.map((s) => `${pad}${s}`).join(',\n')}\n${closePad}]`;
    }
    case 'object': {
      if (node.entries.length === 0) return '{}';
      const list = sortKeys ? sortEntries(node.entries) : node.entries;
      if (unit === null) {
        const inner = list.map(
          (entry) =>
            `${entry.rawKey}:${serializeNode(entry.value, null, depth + 1, sortKeys)}`
        );
        return `{${inner.join(',')}}`;
      }
      const pad = unit.repeat(depth + 1);
      const closePad = unit.repeat(depth);
      const lines = list.map(
        (entry) =>
          `${pad}${entry.rawKey}: ${serializeNode(entry.value, unit, depth + 1, sortKeys)}`
      );
      return `{\n${lines.join(',\n')}\n${closePad}}`;
    }
  }
}

/**
 * Formats, minifies, or validates JSON input without calling JSON.parse.
 */
export function formatJsonText(
  input: string,
  options: {
    mode?: JsonMode;
    indent?: JsonIndentStyle;
    sortKeys?: boolean;
  } = {}
): JsonFormatResult {
  const mode = options.mode ?? 'format';
  const indent = options.indent ?? '2';
  const sortKeys = options.sortKeys ?? false;

  try {
    const ast = parseJsonTree(input);
    if (!ast) {
      return { empty: true, output: '', error: null, depthNotice: null };
    }
    const unit = mode === 'minify' ? null : getIndentUnit(indent);
    return {
      empty: false,
      output: serializeNode(ast, unit, 0, sortKeys),
      error: null,
      depthNotice: null,
    };
  } catch (err) {
    if (err instanceof JsonDepthError) {
      return {
        empty: false,
        output: '',
        error: null,
        depthNotice: err.message,
      };
    }
    if (err instanceof JsonParseError) {
      return {
        empty: false,
        output: '',
        error: {
          message: err.message,
          line: err.line,
          column: err.column,
        },
        depthNotice: null,
      };
    }
    return {
      empty: false,
      output: '',
      error: {
        message: err instanceof Error ? err.message : 'Invalid JSON input.',
        line: 1,
        column: 1,
      },
      depthNotice: null,
    };
  }
}
