import { useState } from 'react';
import { formatBytes } from '../../lib/shared/files';
import { PdfErrorText } from './PdfErrorAlert';

export interface SortableFileEntry {
  id: string;
  file: File;
  previewUrl?: string | null;
  metaText?: string;
  error?: string;
}

export interface SortableFileListProps {
  items: SortableFileEntry[];
  onReorder: (fromIndex: number, toIndex: number) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  itemLabel?: string;
}

export default function SortableFileList({
  items,
  onReorder,
  onRemove,
  onClearAll,
  itemLabel = 'file',
}: SortableFileListProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-label="Selected files" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800">
          {items.length} {items.length === 1 ? itemLabel : `${itemLabel}s`}
        </p>
        <button
          type="button"
          onClick={onClearAll}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Clear all
        </button>
      </div>

      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs">
        {items.map((item, index) => {
          const isDropTarget = dropIndex === index && dragIndex !== null && dragIndex !== index;
          return (
            <li
              key={item.id}
              draggable
              onDragStart={(e) => {
                setDragIndex(index);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(index));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dropIndex !== index) {
                  setDropIndex(index);
                }
              }}
              onDragLeave={() => {
                if (dropIndex === index) {
                  setDropIndex(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from =
                  dragIndex !== null
                    ? dragIndex
                    : Number(e.dataTransfer.getData('text/plain'));
                if (Number.isInteger(from) && from >= 0 && from < items.length && from !== index) {
                  onReorder(from, index);
                }
                setDragIndex(null);
                setDropIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDropIndex(null);
              }}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 transition-colors cursor-grab active:cursor-grabbing ${
                isDropTarget ? 'bg-sky-50' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  aria-hidden="true"
                  className="text-xs font-mono font-semibold text-slate-600 select-none w-5 text-center shrink-0"
                >
                  {index + 1}.
                </span>

                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-md border border-slate-200 object-cover bg-slate-100"
                  />
                ) : (
                  <div className="h-12 w-12 shrink-0 rounded-md border border-slate-200 bg-slate-100 flex items-center justify-center text-[11px] font-semibold text-slate-700">
                    PDF
                  </div>
                )}

                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-medium text-slate-900 max-w-[210px] sm:max-w-sm">
                    {item.file.name}
                  </p>
                  <p className="text-xs text-slate-600">
                    {formatBytes(item.file.size)}
                    {item.metaText && <span className="ml-2 text-slate-600">{item.metaText}</span>}
                  </p>
                  {item.error && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      <PdfErrorText message={item.error} />
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onReorder(index, index - 1)}
                  aria-label={`Move ${item.file.name} up`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Up
                </button>
                <button
                  type="button"
                  disabled={index === items.length - 1}
                  onClick={() => onReorder(index, index + 1)}
                  aria-label={`Move ${item.file.name} down`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Down
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
