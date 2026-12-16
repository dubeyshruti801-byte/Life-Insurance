'use client';
import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search } from 'lucide-react';
import { formatDate, formatINR } from '@/lib/format';
import { EmptyState } from './emptyState';
import { Button } from './button';

function renderCell(row, col) {
  if (col.render) return col.render(row);
  const val = row[col.key];
  if (val === null || val === undefined || val === '') return '—';
  if (col.type === 'money') return <span className="tabular-money font-semibold">{formatINR(val)}</span>;
  if (col.type === 'date') return formatDate(val);
  if (col.type === 'number') return <span className="tabular-money">{Number(val).toLocaleString('en-IN')}</span>;
  return String(val);
}

export function DataTable({
  columns = [],
  rows = [],
  totals = null,
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filters = null,
  onExport,
  page = 1,
  limit = 20,
  total = null,
  onPageChange,
  emptyTitle,
  emptyDescription,
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    return [...rows].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const totalCount = total ?? rows.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  return (
    <div className="space-y-4">
      {(onSearchChange || filters || onExport) && (
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
            {onSearchChange && (
              <div className="relative w-full sm:w-auto sm:min-w-[220px] flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-black/60" />
                <input
                  type="text"
                  value={search ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full min-h-[44px] rounded-[16px] nb-border bg-white pl-10 pr-3.5 text-sm outline-none focus:ring-2 focus:ring-[#2B4EFF]"
                />
              </div>
            )}
            {filters}
          </div>
          {onExport && (
            <Button variant="secondary" size="sm" onClick={onExport}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      )}

      {!sortedRows.length ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          <div className="hidden sm:block overflow-x-auto rounded-[24px] nb-border nb-shadow bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#EEF3FF] border-b-3 border-black">
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className="px-4 py-3 font-display font-bold whitespace-nowrap">
                      {col.sortable !== false ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className="inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>{col.label}</span>
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-black/15">
                {sortedRows.map((row, idx) => (
                  <tr key={row.id ?? idx} className="hover:bg-[#EEF3FF]/50">
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3 align-middle">
                        {renderCell(row, col)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              {totals && (
                <tfoot className="bg-[#FFC229]/35 border-t-3 border-black font-bold">
                  <tr>
                    {columns.map((col, idx) => (
                      <td key={col.key} className="px-4 py-3">
                        {idx === 0 && totals[col.key] === undefined
                          ? 'Total'
                          : totals[col.key] !== undefined
                          ? renderCell(totals, col)
                          : ''}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          <div className="sm:hidden space-y-3">
            {sortedRows.map((row, idx) => (
              <div key={row.id ?? idx} className="rounded-[20px] nb-border nb-shadow-sm bg-white p-4 space-y-2">
                {columns.map((col) => (
                  <div key={col.key} className="flex items-start justify-between gap-3 text-sm">
                    <span className="font-semibold text-black/65 shrink-0">{col.label}</span>
                    <span className="text-right font-medium min-w-0 break-words">{renderCell(row, col)}</span>
                  </div>
                ))}
              </div>
            ))}
            {totals && (
              <div className="rounded-[20px] nb-border nb-shadow-sm bg-[#FFC229]/35 p-4 space-y-2 font-bold">
                <div className="font-display text-sm font-extrabold">Totals</div>
                {columns.map((col) =>
                  totals[col.key] !== undefined ? (
                    <div key={col.key} className="flex items-start justify-between gap-3 text-sm">
                      <span className="font-semibold text-black/75 shrink-0">{col.label}</span>
                      <span className="text-right min-w-0 break-words">{renderCell(totals, col)}</span>
                    </div>
                  ) : null
                )}
              </div>
            )}
          </div>
        </>
      )}

      {onPageChange && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="text-xs font-semibold text-black/70">
            Page {page} of {totalPages} ({totalCount} records)
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
              Previous
            </Button>
            <Button size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
