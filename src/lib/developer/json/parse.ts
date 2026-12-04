export type JsonNode =
  | { kind: 'object'; entries: JsonObjectEntry[] }
  | { kind: 'array'; items: JsonNode[] }
  | { kind: 'string'; raw: string; value: string }
  | { kind: 'number'; raw: string }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'null' };

export interface JsonObjectEntry {
  rawKey: string;
  key: string;
  value: JsonNode;
}

export const MAX_JSON_DEPTH = 1000;

export class JsonDepthError extends Error {
  constructor(maxDepth = MAX_JSON_DEPTH) {
    super(
      `This JSON is nested more than ${maxDepth.toLocaleString()} levels deep, which is too deep to format in the browser.`
    );
    this.name = 'JsonDepthError';
  }
}

export class JsonParseError extends Error {
  readonly line: number;
  readonly column: number;
  readonly reason: string;

  constructor(line: number, column: number, reason: string) {
    super(`Invalid JSON at line ${line}, column ${column}: ${reason}`);
    this.name = 'JsonParseError';
    this.line = line;
    this.column = column;
    this.reason = reason;
  }
}

class Scanner {
  readonly src: string;
  pos = 0;
  line = 1;
  column = 1;

  constructor(src: string) {
    this.src = src;
  }

  peek(): string {
    return this.pos < this.src.length ? this.src[this.pos] : '';
  }

  advance(): string {
    const ch = this.src[this.pos];
    this.pos += 1;
    if (ch === '\n') {
      this.line += 1;
      this.column = 1;
    } else {
      this.column += 1;
    }
    return ch;
  }

  skipWhitespace(): void {
    while (this.pos < this.src.length) {
      const ch = this.src[this.pos];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
        this.advance();
      } else {
        break;
      }
    }
  }

  fail(reason: string): never {
    throw new JsonParseError(this.line, this.column, reason);
  }
}

function isHexDigit(ch: string): boolean {
  return (
    (ch >= '0' && ch <= '9') ||
    (ch >= 'a' && ch <= 'f') ||
    (ch >= 'A' && ch <= 'F')
  );
}

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function parseString(scanner: Scanner): { raw: string; value: string } {
  const startPos = scanner.pos;
  if (scanner.peek() !== '"') {
    scanner.fail('Expected string');
  }
  scanner.advance(); // opening quote

  let value = '';
  while (scanner.pos < scanner.src.length) {
    const ch = scanner.peek();
    if (ch === '"') {
      scanner.advance();
      return {
        raw: scanner.src.slice(startPos, scanner.pos),
        value,
      };
    }

    const code = ch.charCodeAt(0);
    if (code < 0x20) {
      scanner.fail('Unescaped control character in string');
    }

    if (ch === '\\') {
      scanner.advance();
      if (scanner.pos >= scanner.src.length) {
        scanner.fail('Unterminated escape sequence in string');
      }
      const esc = scanner.peek();
      switch (esc) {
        case '"':
          scanner.advance();
          value += '"';
          break;
        case '\\':
          scanner.advance();
          value += '\\';
          break;
        case '/':
          scanner.advance();
          value += '/';
          break;
        case 'b':
          scanner.advance();
          value += '\b';
          break;
        case 'f':
          scanner.advance();
          value += '\f';
          break;
        case 'n':
          scanner.advance();
          value += '\n';
          break;
        case 'r':
          scanner.advance();
          value += '\r';
          break;
        case 't':
          scanner.advance();
          value += '\t';
          break;
        case 'u': {
          scanner.advance();
          let hex = '';
          for (let i = 0; i < 4; i += 1) {
            const h = scanner.peek();
            if (!isHexDigit(h)) {
              scanner.fail('Invalid Unicode escape sequence in string');
            }
            hex += h;
            scanner.advance();
          }
          value += String.fromCharCode(parseInt(hex, 16));
          break;
        }
        default:
          scanner.fail(`Invalid escape character "\\${esc}"`);
      }
      continue;
    }

    value += ch;
    scanner.advance();
  }

  scanner.fail('Unterminated string literal');
}

function parseNumber(scanner: Scanner): JsonNode {
  const startPos = scanner.pos;

  if (scanner.peek() === '-') {
    scanner.advance();
  }

  const first = scanner.peek();
  if (!isDigit(first)) {
    scanner.fail('Expected digit in number');
  }

  if (first === '0') {
    scanner.advance();
    if (isDigit(scanner.peek())) {
      scanner.fail('Leading zeros are not allowed in JSON numbers');
    }
  } else {
    while (isDigit(scanner.peek())) {
      scanner.advance();
    }
  }

  if (scanner.peek() === '.') {
    scanner.advance();
    if (!isDigit(scanner.peek())) {
      scanner.fail('Expected digit after decimal point');
    }
    while (isDigit(scanner.peek())) {
      scanner.advance();
    }
  }

  if (scanner.peek() === 'e' || scanner.peek() === 'E') {
    scanner.advance();
    if (scanner.peek() === '+' || scanner.peek() === '-') {
      scanner.advance();
    }
    if (!isDigit(scanner.peek())) {
      scanner.fail('Expected digit in exponent');
    }
    while (isDigit(scanner.peek())) {
      scanner.advance();
    }
  }

  return {
    kind: 'number',
    raw: scanner.src.slice(startPos, scanner.pos),
  };
}

function parseKeyword(
  scanner: Scanner,
  word: string,
  node: JsonNode
): JsonNode {
  for (let i = 0; i < word.length; i += 1) {
    if (scanner.peek() !== word[i]) {
      scanner.fail(`Unexpected token, expected "${word}"`);
    }
    scanner.advance();
  }
  return node;
}

function parseValue(scanner: Scanner, depth: number): JsonNode {
  scanner.skipWhitespace();
  if (scanner.pos >= scanner.src.length) {
    scanner.fail('Unexpected end of JSON input');
  }

  const ch = scanner.peek();
  if (ch === '{') return parseObject(scanner, depth + 1);
  if (ch === '[') return parseArray(scanner, depth + 1);
  if (ch === '"') {
    const str = parseString(scanner);
    return { kind: 'string', raw: str.raw, value: str.value };
  }
  if (ch === '-' || isDigit(ch)) return parseNumber(scanner);
  if (ch === 't') return parseKeyword(scanner, 'true', { kind: 'boolean', value: true });
  if (ch === 'f') return parseKeyword(scanner, 'false', { kind: 'boolean', value: false });
  if (ch === 'n') return parseKeyword(scanner, 'null', { kind: 'null' });

  scanner.fail(`Unexpected token "${ch}"`);
}

function parseArray(scanner: Scanner, depth: number): JsonNode {
  if (depth > MAX_JSON_DEPTH) {
    throw new JsonDepthError(MAX_JSON_DEPTH);
  }
  scanner.advance(); // '['
  const items: JsonNode[] = [];
  scanner.skipWhitespace();

  if (scanner.peek() === ']') {
    scanner.advance();
    return { kind: 'array', items };
  }

  while (true) {
    items.push(parseValue(scanner, depth));
    scanner.skipWhitespace();
    const ch = scanner.peek();
    if (ch === ',') {
      scanner.advance();
      scanner.skipWhitespace();
      if (scanner.pos >= scanner.src.length) {
        scanner.fail('Unexpected end of JSON array');
      }
      if (scanner.peek() === ']') {
        scanner.fail("Trailing comma before ']'");
      }
      continue;
    }
    if (ch === ']') {
      scanner.advance();
      return { kind: 'array', items };
    }
    scanner.fail(
      scanner.pos >= scanner.src.length
        ? "Expected ',' or ']' in array"
        : `Expected ',' or ']', found "${ch}"`
    );
  }
}

function parseObject(scanner: Scanner, depth: number): JsonNode {
  if (depth > MAX_JSON_DEPTH) {
    throw new JsonDepthError(MAX_JSON_DEPTH);
  }
  scanner.advance(); // '{'
  const entries: JsonObjectEntry[] = [];
  scanner.skipWhitespace();

  if (scanner.peek() === '}') {
    scanner.advance();
    return { kind: 'object', entries };
  }

  while (true) {
    scanner.skipWhitespace();
    if (scanner.peek() !== '"') {
      scanner.fail(
        scanner.pos >= scanner.src.length
          ? 'Expected property name'
          : `Expected property name, found "${scanner.peek()}"`
      );
    }
    const keyTok = parseString(scanner);
    scanner.skipWhitespace();
    if (scanner.peek() !== ':') {
      scanner.fail(
        scanner.pos >= scanner.src.length
          ? "Expected ':' after property name"
          : `Expected ':', found "${scanner.peek()}"`
      );
    }
    scanner.advance();
    const val = parseValue(scanner, depth);
    entries.push({
      rawKey: keyTok.raw,
      key: keyTok.value,
      value: val,
    });

    scanner.skipWhitespace();
    const ch = scanner.peek();
    if (ch === ',') {
      scanner.advance();
      scanner.skipWhitespace();
      if (scanner.peek() !== '"') {
        scanner.fail(
          scanner.pos >= scanner.src.length
            ? "Expected property name after ','"
            : `Expected property name after ',', found "${scanner.peek()}"`
        );
      }
      continue;
    }
    if (ch === '}') {
      scanner.advance();
      return { kind: 'object', entries };
    }
    scanner.fail(
      scanner.pos >= scanner.src.length
        ? "Expected ',' or '}' in object"
        : `Expected ',' or '}', found "${ch}"`
    );
  }
}

/**
 * Parses JSON into an AST without JSON.parse so arbitrary-precision numbers,
 * key ordering, and duplicate keys are preserved cleanly.
 */
export function parseJsonTree(input: string): JsonNode | null {
  const scanner = new Scanner(input);
  scanner.skipWhitespace();
  if (scanner.pos >= scanner.src.length) {
    return null;
  }

  const root = parseValue(scanner, 0);
  scanner.skipWhitespace();
  if (scanner.pos < scanner.src.length) {
    scanner.fail(`Unexpected trailing character "${scanner.peek()}"`);
  }
  return root;
}
