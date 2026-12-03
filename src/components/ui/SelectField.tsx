import { useId } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  id?: string;
  helpText?: string;
}

export default function SelectField({
  label,
  value,
  onChange,
  options,
  id,
  helpText,
}: SelectFieldProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const helpId = helpText ? `${selectId}-help` : undefined;

  return (
    <div>
      <label
        htmlFor={selectId}
        className="block text-sm font-medium text-slate-700 mb-1.5"
      >
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        aria-describedby={helpId}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-xs focus:border-sky-600 focus:outline-2 focus:outline-offset-0 focus:outline-sky-600"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {helpText && (
        <p id={helpId} className="mt-1 text-xs text-slate-500">
          {helpText}
        </p>
      )}
    </div>
  );
}
