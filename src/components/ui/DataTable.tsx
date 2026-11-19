import React from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T, index: number) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string;
  ariaLabel: string;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  emptyMessage?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  ariaLabel,
  title,
  subtitle,
  headerRight,
  emptyMessage = 'No hay registros para mostrar.',
}: DataTableProps<T>) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      {(title || headerRight) && (
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
            {subtitle && <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>}
          </div>
          {headerRight}
        </div>
      )}

      {data.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-600">{emptyMessage}</div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label={ariaLabel}
          className="overflow-x-auto focus:outline-none focus:ring-2 focus:ring-blue-600/30"
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-3.5 sm:px-4 py-3.5 text-xs font-semibold text-slate-600 whitespace-nowrap ${
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                    } ${col.headerClassName ?? ''}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {data.map((row, idx) => (
                <tr key={rowKey(row, idx)} className="hover:bg-slate-50/80">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3.5 sm:px-4 py-3.5 text-sm text-slate-900 align-middle ${
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                      } ${col.cellClassName ?? ''}`}
                    >
                      {col.render(row, idx)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
