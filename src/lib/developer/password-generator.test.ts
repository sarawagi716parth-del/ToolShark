import { describe, expect, it } from 'vitest';
import {
  buildCharacterSets,
  DIGIT_CHARS,
  evaluatePasswordStrength,
  generatePasswords,
  LOWERCASE_CHARS,
  randomIndex,
  SYMBOL_CHARS,
  UPPERCASE_CHARS,
  type ByteRandomSource,
} from './password-generator';

describe('password-generator', () => {
  it('uses exact symbol set size 27 and pool 89 with expected 103.6-bit Very strong score', () => {
    expect(SYMBOL_CHARS).toHaveLength(27);
    const sets = buildCharacterSets({
      length: 16,
      uppercase: true,
      lowercase: true,
      digits: true,
      symbols: true,
      excludeLookalikes: false,
    });
    const poolSize = sets.reduce((sum, s) => sum + s.length, 0);
    expect(poolSize).toBe(89);

    const strength = evaluatePasswordStrength(16, 89);
    expect(strength.entropyBits).toBe(103.6);
    expect(strength.strengthLabel).toBe('Very strong');

    expect(evaluatePasswordStrength(6, 10).strengthLabel).toBe('Weak');
    expect(evaluatePasswordStrength(10, 26).strengthLabel).toBe('Fair');
    expect(evaluatePasswordStrength(14, 26).strengthLabel).toBe('Strong');
  });

  it('guarantees exact length and presence of every selected set across 1000 runs', () => {
    const res = generatePasswords({
      length: 16,
      uppercase: true,
      lowercase: true,
      digits: true,
      symbols: true,
      excludeLookalikes: false,
      count: 50,
    });
    expect(res.passwords).toHaveLength(50);

    for (let batch = 0; batch < 20; batch += 1) {
      const batchRes = generatePasswords({
        length: 12,
        uppercase: true,
        lowercase: true,
        digits: true,
        symbols: true,
        excludeLookalikes: false,
        count: 50,
      });
      for (const pwd of batchRes.passwords) {
        expect(pwd).toHaveLength(12);
        expect([...pwd].some((c) => UPPERCASE_CHARS.includes(c))).toBe(true);
        expect([...pwd].some((c) => LOWERCASE_CHARS.includes(c))).toBe(true);
        expect([...pwd].some((c) => DIGIT_CHARS.includes(c))).toBe(true);
        expect([...pwd].some((c) => SYMBOL_CHARS.includes(c))).toBe(true);
      }
    }
  });

  it('excludes lookalike characters when enabled and validates invalid options', () => {
    const res = generatePasswords({
      length: 64,
      uppercase: true,
      lowercase: true,
      digits: true,
      symbols: true,
      excludeLookalikes: true,
      count: 20,
    });
    for (const pwd of res.passwords) {
      expect(pwd).not.toMatch(/[Il1O0o]/);
    }

    expect(() =>
      generatePasswords({
        length: 3,
        uppercase: true,
        lowercase: true,
        digits: true,
        symbols: true,
        excludeLookalikes: false,
      })
    ).toThrow();
    expect(() =>
      generatePasswords({
        length: 16,
        uppercase: false,
        lowercase: false,
        digits: false,
        symbols: false,
        excludeLookalikes: false,
      })
    ).toThrow();
  });

  it('rejects boundary values >= 2^32 - (2^32 % n) cleanly in randomIndex', () => {
    // n = 3 -> 2^32 = 4294967296, 2^32 % 3 = 1 -> limit = 4294967295 (0xffffffff is rejected)
    const draws: number[][] = [
      [0xff, 0xff, 0xff, 0xff], // 4294967295 >= limit -> must be rejected
      [0x00, 0x00, 0x00, 0x05], // 5 < limit -> returns 5 % 3 = 2
    ];
    let idx = 0;
    const fakeSource: ByteRandomSource = (buf) => {
      const next = draws[idx++];
      buf.set(next);
    };

    expect(randomIndex(3, fakeSource)).toBe(2);
    expect(idx).toBe(2);
  });
});
