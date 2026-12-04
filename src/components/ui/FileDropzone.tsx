import { useEffect, useId, useRef, useState } from 'react';

export interface FileDropzoneProps {
  accept: string;
  multiple?: boolean;
  maxFiles?: number;
  maxFileSizeMB?: number;
  largeFileWarningText?: string;
  currentCount?: number;
  helpText?: string;
  onFiles: (files: File[]) => void;
}

function matchesAccept(file: File, acceptRules: string[]): boolean {
  if (acceptRules.length === 0) return true;
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  for (const rule of acceptRules) {
    if (rule.startsWith('.')) {
      if (name.endsWith(rule)) return true;
    } else if (rule.endsWith('/*')) {
      const prefix = rule.slice(0, -1);
      if (mime.startsWith(prefix)) return true;
    } else if (mime === rule) {
      return true;
    }
  }
  return false;
}

async function materializeFile(file: File): Promise<File> {
  // Copy smaller files into memory immediately so later reads and blob: previews
  // cannot hit detached native File handles in browsers like WebKit.
  if (file.size > 10 * 1024 * 1024) {
    return file;
  }
  try {
    const buffer = await file.arrayBuffer();
    return new File([buffer], file.name, {
      type: file.type,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  }
}

export default function FileDropzone({
  accept,
  multiple = true,
  maxFiles = 20,
  maxFileSizeMB = 50,
  largeFileWarningText = 'Large file, this may be slow on phones.',
  currentCount = 0,
  helpText,
  onFiles,
}: FileDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const onFilesRef = useRef(onFiles);
  onFilesRef.current = onFiles;

  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);

  const acceptRules = accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const handleIncomingFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    if (list.length === 0) return;

    const nextErrors: string[] = [];
    const nextWarnings: string[] = [];
    const accepted: File[] = [];

    const effectiveMax = multiple ? maxFiles : 1;
    const remainingSlots = Math.max(0, effectiveMax - currentCount);

    for (const file of list) {
      if (!matchesAccept(file, acceptRules)) {
        nextErrors.push(`"${file.name}" has an unsupported file type.`);
        continue;
      }
      if (accepted.length >= remainingSlots) {
        nextErrors.push(
          `"${file.name}" was skipped (maximum ${effectiveMax} ${
            effectiveMax === 1 ? 'file' : 'files'
          } allowed).`
        );
        continue;
      }
      if (file.size > maxFileSizeMB * 1024 * 1024) {
        nextWarnings.push(`"${file.name}": ${largeFileWarningText}`);
      }
      accepted.push(file);
    }

    setErrors(nextErrors);
    setWarnings(nextWarnings);

    if (accepted.length > 0) {
      Promise.all(accepted.map(materializeFile)).then((materialized) => {
        onFilesRef.current(materialized);
      });
    }
  };

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.files;
      if (items && items.length > 0) {
        e.preventDefault();
        handleIncomingFiles(items);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const openPicker = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.click();
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        tabIndex={-1}
        aria-label="Choose files"
        className="sr-only"
        onClick={(e) => {
          e.stopPropagation();
          e.currentTarget.value = '';
        }}
        onChange={(e) => {
          if (e.target.files) {
            handleIncomingFiles(e.target.files);
          }
        }}
      />
      <div
        role="button"
        tabIndex={0}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files.length > 0) {
            handleIncomingFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
          isDragging
            ? 'border-sky-600 bg-sky-50'
            : 'border-slate-300 bg-white hover:border-sky-400 hover:bg-sky-50/40'
        }`}
      >
        <p className="text-base font-semibold text-slate-900">
          Drop files here, paste (Ctrl+V), or
        </p>
        <div className="mt-3">
          <span className="inline-flex items-center justify-center rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white shadow-xs">
            Choose files
          </span>
        </div>
        {helpText && (
          <p className="mt-3 text-xs text-slate-600">{helpText}</p>
        )}
        <p className="mt-1.5 text-xs font-medium text-sky-800">
          Your files never leave your device.
        </p>
      </div>

      {warnings.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900 space-y-1"
        >
          {warnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
        </div>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 space-y-1"
        >
          {errors.map((err, i) => (
            <p key={i}>{err}</p>
          ))}
        </div>
      )}
    </div>
  );
}
