import { useId } from 'react';
import { parseIsoDate } from '../../lib/shared/dates';

export interface DateFieldProps {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  id?: string;
  min?: string;
  max?: string;
  helpText?: string;
  error?: string | null;
  requiredMessage?: string;
}

export default function DateField({
  label,
  value,
  onChange,
  id,
  min,
  max,
  helpText,
  error,
  requiredMessage = 'Enter a valid date',
}: DateFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helpId = helpText ? `${inputId}-help` : undefined;
  const parsed = parseIsoDate(value);
  const resolvedError = error ?? (parsed === null ? requiredMessage : null);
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
      <input
        id={inputId}
        type="date"
        value={value}
        min={min}
        max={max}
        aria-invalid={Boolean(resolvedError)}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 shadow-xs focus:outline-2 focus:outline-offset-0 ${
          resolvedError
            ? 'border-red-400 focus:border-red-500 focus:outline-red-500'
            : 'border-slate-300 focus:border-sky-600 focus:outline-sky-600'
        }`}
      />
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
