export interface DataTableColumn<T> {
  key: keyof T;
  header: string;
  align?: 'left' | 'right';
  format?: (row: T) => string;
  csvValue?: (row: T) => string | number;
}

export interface DataTableProps<T extends object> {
  title: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  filename: string;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvString<T extends object>(
  columns: DataTableColumn<T>[],
  rows: T[]
): string {
  const headerLine = columns.map((col) => escapeCsvCell(col.header)).join(',');
  const dataLines = rows.map((row) =>
    columns
      .map((col) => {
        const raw = col.csvValue
          ? col.csvValue(row)
          : col.format
            ? col.format(row)
            : String(row[col.key] ?? '');
        return escapeCsvCell(raw);
      })
      .join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
}

export default function DataTable<T extends object>({
  title,
  columns,
  rows,
  filename,
}: DataTableProps<T>) {
  if (rows.length === 0) {
    return null;
  }

  const handleDownloadCsv = () => {
    const csv = buildCsvString(columns, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label={title} className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Download CSV
        </button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((col) => (
                <th
                  key={String(col.key)}
                  scope="col"
                  className={`px-4 py-2.5 font-semibold text-slate-700 whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, idx) => (
              <tr key={idx} className="hover:bg-slate-50/70">
                {columns.map((col) => (
                  <td
                    key={String(col.key)}
                    className={`px-4 py-2 text-slate-700 whitespace-nowrap ${
                      col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                    }`}
                  >
                    {col.format ? col.format(row) : String(row[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
