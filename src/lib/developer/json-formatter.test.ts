import { describe, expect, it } from 'vitest';
import { formatJsonText } from './json-formatter';
import { parseJsonTree } from './json/parse';

describe('json-formatter', () => {
  it('formats with 2 spaces and supports recursive sorting A to Z', () => {
    const formatted = formatJsonText('{"b":2,"a":[1,2]}', {
      mode: 'format',
      indent: '2',
    });
    expect(formatted.error).toBeNull();
    expect(formatted.empty).toBe(false);
    expect(formatted.output).toBe(
      '{\n  "b": 2,\n  "a": [\n    1,\n    2\n  ]\n}'
    );

    const sorted = formatJsonText('{"b":{"d":4,"c":3},"a":1}', {
      mode: 'format',
      indent: '2',
      sortKeys: true,
    });
    expect(sorted.error).toBeNull();
    expect(sorted.output).toBe(
      '{\n  "a": 1,\n  "b": {\n    "c": 3,\n    "d": 4\n  }\n}'
    );
  });

  it('preserves large integer literals and trailing decimals without JSON.parse loss', () => {
    const input = '{"id":12345678901234567890,"x":1.50}';
    const formatted = formatJsonText(input, { mode: 'format', indent: '2' });
    expect(formatted.error).toBeNull();
    expect(formatted.output).toContain('12345678901234567890');
    expect(formatted.output).toContain('1.50');

    const minified = formatJsonText(formatted.output, { mode: 'minify' });
    expect(minified.output).toBe(input);
  });

  it('preserves duplicate keys and string escapes/emojis cleanly', () => {
    const dup = '{"a":1,"a":2}';
    const ast = parseJsonTree(dup);
    expect(ast?.kind).toBe('object');
    if (ast?.kind === 'object') {
      expect(ast.entries).toHaveLength(2);
    }
    expect(formatJsonText(dup, { mode: 'minify' }).output).toBe(dup);

    const tricky = '{"q":"a\\"b\\\\c\\u0041😀"}';
    expect(formatJsonText(tricky, { mode: 'minify' }).output).toBe(tricky);
  });

  it('reports exact line and column of invalid syntax', () => {
    const trailing = formatJsonText('{"a":1,}');
    expect(trailing.error?.line).toBe(1);
    expect(trailing.error?.column).toBe(8);
    expect(trailing.error?.message).toContain('Invalid JSON at line 1, column 8:');

    const missingComma = formatJsonText('{\n  "a": 1\n  "b": 2\n}');
    expect(missingComma.error?.line).toBe(3);
    expect(missingComma.error?.column).toBe(3);
    expect(missingComma.error?.message).toContain(
      'Invalid JSON at line 3, column 3:'
    );

    const badEscape = formatJsonText('{"a":"\\x"}');
    expect(badEscape.error?.line).toBe(1);
  });

  it('returns empty hint state on blank input without error', () => {
    const empty = formatJsonText('   \n  ');
    expect(empty.empty).toBe(true);
    expect(empty.error).toBeNull();
    expect(empty.depthNotice).toBeNull();
    expect(empty.output).toBe('');
  });

  it('handles 1,000 nesting levels cleanly and flags 1,001 and 20,000 levels as too deep without invalid JSON label', () => {
    const deep1000 = '['.repeat(1000) + ']'.repeat(1000);
    const ok = formatJsonText(deep1000, { mode: 'minify' });
    expect(ok.error).toBeNull();
    expect(ok.depthNotice).toBeNull();
    expect(ok.output).toBe(deep1000);

    const deep1001 = '['.repeat(1001) + ']'.repeat(1001);
    const over1000 = formatJsonText(deep1001);
    expect(over1000.error).toBeNull();
    expect(over1000.depthNotice).toBe(
      'This JSON is nested more than 1,000 levels deep, which is too deep to format in the browser.'
    );

    const deep20000 = '['.repeat(20000) + ']'.repeat(20000);
    const over20k = formatJsonText(deep20000);
    expect(over20k.error).toBeNull();
    expect(over20k.depthNotice).toBe(
      'This JSON is nested more than 1,000 levels deep, which is too deep to format in the browser.'
    );
  });
});
