import { useState, type ReactNode } from 'react';

export interface SecondaryResultItem {
  label: string;
  value: string;
  copyText?: string;
}

export interface ResultPanelProps {
  mainLabel: string;
  mainValue: string;
  mainCopyText?: string;
  secondary?: SecondaryResultItem[];
  invalid?: boolean;
  invalidMessage?: string;
  note?: string | null;
  children?: ReactNode;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }
    } catch {
      // Clipboard API may be unavailable in insecure or restricted contexts.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export default function ResultPanel({
  mainLabel,
  mainValue,
  mainCopyText,
  secondary = [],
  invalid = false,
  invalidMessage = 'Enter valid values to see the result',
  note,
  children,
}: ResultPanelProps) {
  if (invalid) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
        <p className="text-sm font-medium text-slate-600">{invalidMessage}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">
            {mainLabel}
          </p>
          <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 break-words">
            {mainValue}
          </p>
        </div>
        <CopyButton text={mainCopyText ?? mainValue} label={mainLabel} />
      </div>

      {note && (
        <p className="mt-3 rounded-md border border-sky-200 bg-white px-3 py-2 text-sm font-medium text-slate-700">
          {note}
        </p>
      )}

      {children && <div className="mt-4">{children}</div>}

      {secondary.length > 0 && (
        <dl className="mt-5 divide-y divide-sky-200/70 border-t border-sky-200/80">
          {secondary.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <dt className="text-sm text-slate-600">{item.label}</dt>
              <dd className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-slate-900 text-right break-words">
                  {item.value}
                </span>
                <CopyButton
                  text={item.copyText ?? item.value}
                  label={item.label}
                />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
