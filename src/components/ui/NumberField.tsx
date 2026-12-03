import { useId } from 'react';
import { parseNumber } from '../../lib/shared/number';

export interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (rawValue: string, parsedValue: number | null) => void;
  id?: string;
  prefix?: string;
  suffix?: string;
  helpText?: string;
  error?: string | null;
  placeholder?: string;
  requiredMessage?: string;
}

export default function NumberField({
  label,
  value,
  onChange,
  id,
  prefix,
  suffix,
  helpText,
  error,
  placeholder,
  requiredMessage = 'Enter a valid number',
}: NumberFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helpId = helpText ? `${inputId}-help` : undefined;
  const parsed = parseNumber(value);
  const resolvedError =
    error ?? (parsed === null ? requiredMessage : null);
  const errorId = resolvedError ? `${inputId}-error` : undefined;
  const describedBy =
    [helpId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-slate-700 mb-1.5"
      >
        {label}
      </label>
      <div
        className={`flex items-center rounded-lg border bg-white shadow-xs transition-colors focus-within:outline-2 focus-within:outline-offset-0 ${
          resolvedError
            ? 'border-red-400 focus-within:border-red-500 focus-within:outline-red-500'
            : 'border-slate-300 focus-within:border-sky-600 focus-within:outline-sky-600'
        }`}
      >
        {prefix && (
          <span className="pl-3 pr-1.5 text-sm font-medium text-slate-500 select-none">
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          value={value}
          placeholder={placeholder}
          aria-invalid={Boolean(resolvedError)}
          aria-describedby={describedBy}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next, parseNumber(next));
          }}
          className={`w-full min-w-0 bg-transparent py-2 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none ${
            prefix ? 'pl-1' : 'pl-3'
          } ${suffix ? 'pr-1' : 'pr-3'}`}
        />
        {suffix && (
          <span className="pr-3 pl-1.5 text-sm font-medium text-slate-500 select-none">
            {suffix}
          </span>
        )}
      </div>
      {helpText && (
        <p id={helpId} className="mt-1 text-xs text-slate-500">
          {helpText}
        </p>
      )}
      {resolvedError && (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-red-600">
          {resolvedError}
        </p>
      )}
    </div>
  );
}
