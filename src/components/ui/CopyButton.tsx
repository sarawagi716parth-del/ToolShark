import { useEffect, useRef, useState } from 'react';

export interface CopyButtonProps {
  text: string;
  label?: string;
  buttonText?: string;
  disabled?: boolean;
  className?: string;
}

export default function CopyButton({
  text,
  label,
  buttonText = 'Copy',
  disabled = false,
  className = '',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (disabled) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          setCopied(false);
          timerRef.current = null;
        }, 2000);
      }
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const displayText = copied ? 'Copied' : buttonText;
  const computedAriaLabel = label
    ? copied
      ? `Copied ${label}`
      : buttonText === 'Copy'
        ? `Copy ${label}`
        : `${buttonText}: ${label}`
    : undefined;

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={disabled}
      aria-label={computedAriaLabel}
      className={`shrink-0 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${className}`}
    >
      {displayText}
    </button>
  );
}
