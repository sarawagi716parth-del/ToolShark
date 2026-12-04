export const UPPERCASE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const LOWERCASE_CHARS = 'abcdefghijklmnopqrstuvwxyz';
export const DIGIT_CHARS = '0123456789';
export const SYMBOL_CHARS = '!@#$%^&*()-_=+[]{};:,.<>/?~';
const LOOKALIKE_RE = /[Il1O0o]/g;

export type ByteRandomSource = (bytes: Uint8Array) => void;

export interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeLookalikes: boolean;
  count?: number;
}

export type PasswordStrengthLabel =
  | 'Weak'
  | 'Fair'
  | 'Strong'
  | 'Very strong';

export interface PasswordGenerationResult {
  passwords: string[];
  poolSize: number;
  entropyBits: number;
  strengthLabel: PasswordStrengthLabel;
}

function defaultByteSource(bytes: Uint8Array): void {
  globalThis.crypto.getRandomValues(bytes);
}

/**
 * Unbiased uniform integer in [0, n) using 32-bit rejection sampling.
 */
export function randomIndex(
  n: number,
  source: ByteRandomSource = defaultByteSource
): number {
  if (!Number.isInteger(n) || n <= 0 || n > 0x1_0000_0000) {
    throw new Error(`Invalid range size: ${n}`);
  }
  if (n === 1) return 0;

  const limit = 0x1_0000_0000 - (0x1_0000_0000 % n);
  const buf = new Uint8Array(4);

  while (true) {
    source(buf);
    const val =
      ((buf[0] << 24) >>> 0) + (buf[1] << 16) + (buf[2] << 8) + buf[3];
    if (val < limit) {
      return val % n;
    }
  }
}

export function buildCharacterSets(options: PasswordOptions): string[] {
  const filter = (chars: string) =>
    options.excludeLookalikes ? chars.replace(LOOKALIKE_RE, '') : chars;

  const sets: string[] = [];
  if (options.uppercase) sets.push(filter(UPPERCASE_CHARS));
  if (options.lowercase) sets.push(filter(LOWERCASE_CHARS));
  if (options.digits) sets.push(filter(DIGIT_CHARS));
  if (options.symbols) sets.push(filter(SYMBOL_CHARS));
  return sets.filter((s) => s.length > 0);
}

export function evaluatePasswordStrength(
  length: number,
  poolSize: number
): { entropyBits: number; strengthLabel: PasswordStrengthLabel } {
  if (length <= 0 || poolSize <= 1) {
    return { entropyBits: 0, strengthLabel: 'Weak' };
  }
  const entropyBits = Math.round(length * Math.log2(poolSize) * 10) / 10;
  let strengthLabel: PasswordStrengthLabel = 'Very strong';
  if (entropyBits < 40) strengthLabel = 'Weak';
  else if (entropyBits < 60) strengthLabel = 'Fair';
  else if (entropyBits < 80) strengthLabel = 'Strong';
  return { entropyBits, strengthLabel };
}

/**
 * Generates cryptographically random passwords guaranteeing at least one
 * character from each selected set at random positions.
 */
export function generatePasswords(
  options: PasswordOptions,
  source: ByteRandomSource = defaultByteSource
): PasswordGenerationResult {
  const length = Math.trunc(options.length);
  if (!Number.isFinite(length) || length < 4 || length > 128) {
    throw new Error('Password length must be between 4 and 128.');
  }

  const count = Math.trunc(options.count ?? 1);
  if (!Number.isFinite(count) || count < 1 || count > 50) {
    throw new Error('Count must be between 1 and 50.');
  }

  const sets = buildCharacterSets(options);
  if (sets.length === 0) {
    throw new Error('Select at least one character set.');
  }
  if (length < sets.length) {
    throw new Error(
      `Password length must be at least ${sets.length} to include one from each selected set.`
    );
  }

  const pool = sets.join('');
  const poolSize = pool.length;
  const { entropyBits, strengthLabel } = evaluatePasswordStrength(
    length,
    poolSize
  );

  const passwords: string[] = [];
  for (let c = 0; c < count; c += 1) {
    const chars: string[] = [];
    for (const set of sets) {
      chars.push(set[randomIndex(set.length, source)]);
    }
    while (chars.length < length) {
      chars.push(pool[randomIndex(pool.length, source)]);
    }
    // Fisher-Yates shuffle so guaranteed characters sit at random positions
    for (let i = chars.length - 1; i > 0; i -= 1) {
      const j = randomIndex(i + 1, source);
      const tmp = chars[i];
      chars[i] = chars[j];
      chars[j] = tmp;
    }
    passwords.push(chars.join(''));
  }

  return {
    passwords,
    poolSize,
    entropyBits,
    strengthLabel,
  };
}
