import React, { useMemo } from 'react';
import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { buildAuditLogColumns } from './auditLogTableColumns';

export default function AuditLogTable({
    rows = [],
    viewMode = 'combined',
    sort = 'created_at',
    direction = 'desc',
    loading = false,
    onSort,
    onSelectRow,
}) {
    const columns = useMemo(
        () => buildAuditLogColumns({ viewMode, onSelectRow }),
        [viewMode, onSelectRow]
    );

    const table = useReactTable({
        data: rows,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    if (rows.length === 0) {
        return (
            <div className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700/70 rounded-xl p-10 text-center shadow-softer">
                <i className="ph-duotone ph-clock-counter-clockwise text-4xl text-slate-300 dark:text-slate-600"></i>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mt-2">
                    Belum ada catatan audit yang sesuai filter
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Ubah filter pencarian atau rentang tanggal untuk melihat histori aktivitas lainnya.
                </p>
            </div>
        );
    }

    return (
        <div className="relative bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700/70 rounded-xl shadow-softer overflow-hidden">
            {loading && (
                <div className="absolute inset-0 z-10 bg-white/50 dark:bg-surface-900/50 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
                    <span className="px-3 py-1.5 rounded-lg bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700 text-xs font-semibold text-brand-600 dark:text-brand-400 shadow-sm">
                        Memuat data tabel...
                    </span>
                </div>
            )}
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-surface-50 dark:bg-surface-900/60 border-b border-surface-200 dark:border-slate-700/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <tr key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    const sortKey = header.column.columnDef.sortKey;
                                    const isSorted = sortKey && sort === sortKey;

                                    return (
                                        <th
                                            key={header.id}
                                            onClick={() => sortKey && onSort(sortKey)}
                                            className={`px-4 py-3 whitespace-nowrap ${
                                                sortKey ? 'cursor-pointer select-none group hover:text-slate-800 dark:hover:text-white' : ''
                                            }`}
                                        >
                                            <span className="inline-flex items-center gap-1.5">
                                                {flexRender(header.column.columnDef.header, header.getContext())}
                                                {sortKey && (
                                                    <i
                                                        className={`ph text-sm transition-colors ${
                                                            isSorted
                                                                ? direction === 'asc'
                                                                    ? 'ph-caret-up text-brand-600 dark:text-brand-400'
                                                                    : 'ph-caret-down text-brand-600 dark:text-brand-400'
                                                                : 'ph-caret-up-down text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-400'
                                                        }`}
                                                        aria-hidden="true"
                                                    ></i>
                                                )}
                                            </span>
                                        </th>
                                    );
                                })}
                            </tr>
                        ))}
                    </thead>
                    <tbody className="divide-y divide-surface-100 dark:divide-slate-700/60 text-xs">
                        {table.getRowModel().rows.map((row) => (
                            <tr
                                key={row.id}
                                className="odd:bg-white even:bg-surface-50/80 dark:odd:bg-surface-800 dark:even:bg-surface-900/40 hover:bg-brand-50/40 dark:hover:bg-surface-700/40 transition-colors align-top"
                            >
                                {row.getVisibleCells().map((cell) => (
                                    <td key={cell.id} className="px-4 py-3">
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
