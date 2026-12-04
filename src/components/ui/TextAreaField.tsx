import { useId } from 'react';

export interface TextAreaFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
  helpText?: string;
  error?: string | null;
  placeholder?: string;
  rows?: number;
  spellCheck?: boolean;
  readOnly?: boolean;
  showCount?: boolean;
  monospace?: boolean;
}

export default function TextAreaField({
  label,
  value,
  onChange,
  id,
  helpText,
  error,
  placeholder,
  rows = 8,
  spellCheck = false,
  readOnly = false,
  showCount = true,
  monospace = true,
}: TextAreaFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helpId = helpText ? `${inputId}-help` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [helpId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-slate-700"
        >
          {label}
        </label>
        {showCount && (
          <span className="text-xs text-slate-500">
            {value.length.toLocaleString()} characters
          </span>
        )}
      </div>
      <textarea
        id={inputId}
        value={value}
        rows={rows}
        placeholder={placeholder}
        spellCheck={spellCheck}
        readOnly={readOnly}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 transition-colors focus:outline-2 focus:outline-offset-0 ${
          monospace ? 'font-mono' : ''
        } ${
          readOnly ? 'bg-slate-50' : ''
        } ${
          error
            ? 'border-red-400 focus:border-red-500 focus:outline-red-500'
            : 'border-slate-300 focus:border-sky-600 focus:outline-sky-600'
        }`}
      />
      {helpText && (
        <p id={helpId} className="mt-1 text-xs text-slate-500">
          {helpText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
