import { describe, expect, it } from 'vitest';
import { decodeAscii85, decodeAsciiHex } from './filters';

describe('decodeAscii85', () => {
  it('decodes standard ASCII85 text with ~> end marker and whitespace', () => {
    // "Man " = 77, 97, 110, 32 -> "9jqo^"
    const encoded = new TextEncoder().encode(
      '9jqo^ BlbD- BleB1\nDJ+*+ F(f,q~>'
    );
    const decoded = decodeAscii85(encoded);
    expect(new TextDecoder().decode(decoded)).toBe('Man is distinguished');
  });

  it('handles z zero runs and partial tail tuples cleanly', () => {
    const encoded = new TextEncoder().encode('z<~9jqo~>');
    // Wait: '<~' is only recognized at start, test standard PDF body with z + 2-char tail "9j"
    void encoded;
    const zAndTail = new TextEncoder().encode('z!!~>');
    // '!!' padded with 'uuu' = 0*85^4 + 0*85^3 + 84*85^2 + 84*85 + 84 = 614124 = 0x00095EEC -> 1st byte = 0x00
    expect(Array.from(decodeAscii85(zAndTail))).toEqual([0, 0, 0, 0, 0]);

    const twoBytes = new TextEncoder().encode('9jq~>');
    // "9jqo^" first 2 bytes of "Man " -> "Ma"
    expect(new TextDecoder().decode(decodeAscii85(twoBytes))).toBe('Ma');
  });

  it('rejects invalid ASCII85 sequences', () => {
    expect(() => decodeAscii85(new TextEncoder().encode('az~>'))).toThrow();
    expect(() => decodeAscii85(new TextEncoder().encode('A~>'))).toThrow();
  });
});

describe('decodeAsciiHex', () => {
  it('decodes hex pairs, ignores whitespace, stops at >, and pads odd trailing digit', () => {
    const encoded = new TextEncoder().encode('48 65 6C 6C 6F > ignored');
    expect(new TextDecoder().decode(decodeAsciiHex(encoded))).toBe('Hello');

    const odd = new TextEncoder().encode('4A F>');
    expect(Array.from(decodeAsciiHex(odd))).toEqual([0x4a, 0xf0]);
  });

  it('rejects non-hex characters cleanly', () => {
    expect(() => decodeAsciiHex(new TextEncoder().encode('48 ZZ>'))).toThrow();
  });
});
