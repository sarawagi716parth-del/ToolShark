import { useCallback, useEffect, useId, useState } from 'react';
import { withToolErrorBoundary } from '../../ui/ToolErrorBoundary';
import {
  buildCharacterSets,
  evaluatePasswordStrength,
  generatePasswords,
} from '../../../lib/developer/password-generator';
import { downloadText } from '../../../lib/shared/download';
import CopyButton from '../../ui/CopyButton';
import NumberField from '../../ui/NumberField';

function PasswordGenerator() {
  const sliderId = useId();
  const [lengthInput, setLengthInput] = useState('16');
  const [countInput, setCountInput] = useState('1');
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeLookalikes, setExcludeLookalikes] = useState(false);

  const [passwords, setPasswords] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const parsedLength = Number(lengthInput);
  const validLength =
    Number.isInteger(parsedLength) && parsedLength >= 4 && parsedLength <= 128
      ? parsedLength
      : null;

  const parsedCount = Number(countInput);
  const validCount =
    Number.isInteger(parsedCount) && parsedCount >= 1 && parsedCount <= 50
      ? parsedCount
      : null;

  const sets = buildCharacterSets({
    length: validLength ?? 16,
    uppercase,
    lowercase,
    digits,
    symbols,
    excludeLookalikes,
  });
  const poolSize = sets.reduce((sum, s) => sum + s.length, 0);
  const strength =
    validLength !== null && poolSize > 1
      ? evaluatePasswordStrength(validLength, poolSize)
      : null;

  const regenerate = useCallback(() => {
    if (validLength === null) {
      setError('Length must be a whole number from 4 to 128.');
      setPasswords([]);
      return;
    }
    if (validCount === null) {
      setError('How many must be a whole number from 1 to 50.');
      setPasswords([]);
      return;
    }
    try {
      const res = generatePasswords({
        length: validLength,
        count: validCount,
        uppercase,
        lowercase,
        digits,
        symbols,
        excludeLookalikes,
      });
      setPasswords(res.passwords);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate passwords.'
      );
      setPasswords([]);
    }
  }, [
    validLength,
    validCount,
    uppercase,
    lowercase,
    digits,
    symbols,
    excludeLookalikes,
  ]);

  // Run generation after hydration using browser Web Crypto only (avoids SSR mismatch)
  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const strengthColor =
    strength?.strengthLabel === 'Very strong'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : strength?.strengthLabel === 'Strong'
        ? 'bg-sky-50 border-sky-200 text-sky-800'
        : strength?.strengthLabel === 'Fair'
          ? 'bg-amber-50 border-amber-200 text-amber-800'
          : 'bg-red-50 border-red-200 text-red-800';

  const allText = passwords.join('\n');

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div className="space-y-2">
            <NumberField
              label="Password length"
              value={lengthInput}
              onChange={(raw) => setLengthInput(raw)}
              helpText="4 to 128 characters"
              error={
                validLength === null
                  ? 'Enter a whole number between 4 and 128.'
                  : null
              }
            />
            <div>
              <label htmlFor={sliderId} className="sr-only">
                Password length slider
              </label>
              <input
                id={sliderId}
                type="range"
                min={4}
                max={128}
                value={validLength ?? 16}
                onChange={(e) => setLengthInput(e.target.value)}
                className="w-full accent-sky-600"
              />
            </div>
          </div>

          <NumberField
            label="How many passwords"
            value={countInput}
            onChange={(raw) => setCountInput(raw)}
            helpText="1 to 50"
            error={
              validCount === null
                ? 'Enter a whole number between 1 and 50.'
                : null
            }
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">
            Character sets
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={uppercase}
                onChange={(e) => setUppercase(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Uppercase (A–Z)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={lowercase}
                onChange={(e) => setLowercase(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Lowercase (a–z)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={digits}
                onChange={(e) => setDigits(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Digits (0–9)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={symbols}
                onChange={(e) => setSymbols(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              <span>Symbols (!@#$%^&amp;*-_=+...)</span>
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={excludeLookalikes}
              onChange={(e) => setExcludeLookalikes(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            <span>Exclude look-alike characters (I, l, 1, O, 0, o)</span>
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={regenerate}
              className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Generate new
            </button>
            {strength && (
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${strengthColor}`}
              >
                {strength.entropyBits} bits &middot; {strength.strengthLabel}
              </span>
            )}
          </div>

          {passwords.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton
                text={allText}
                label="all generated passwords"
                buttonText={passwords.length === 1 ? 'Copy password' : 'Copy all'}
              />
              <button
                type="button"
                onClick={() => downloadText(allText, 'toolshark-passwords.txt')}
                className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Download .txt
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {passwords.length > 0 && (
        <ul
          aria-label="Generated passwords"
          className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs"
        >
          {passwords.map((pwd, idx) => (
            <li
              key={idx}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <code className="font-mono text-sm sm:text-base text-slate-900 break-all select-all">
                {pwd}
              </code>
              <CopyButton text={pwd} label={`password ${idx + 1}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default withToolErrorBoundary(PasswordGenerator);
