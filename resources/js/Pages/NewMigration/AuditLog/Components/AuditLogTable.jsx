import React, { useMemo } from 'react';
import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { buildAuditLogColumns } from './auditLogTableColumns';

export default function AuditLogTable({
    rows = [],
    viewMode = 'combined',
    sort = 'created_at',
    direction = 'desc',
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
        <div className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700/70 rounded-xl shadow-softer overflow-hidden">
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
                                                sortKey ? 'cursor-pointer select-none hover:text-slate-800 dark:hover:text-white' : ''
                                            }`}
                                        >
                                            <span className="inline-flex items-center gap-1">
                                                {flexRender(header.column.columnDef.header, header.getContext())}
                                                {isSorted && (
                                                    <span className="text-brand-600 dark:text-brand-400">
                                                        {direction === 'asc' ? '↑' : '↓'}
                                                    </span>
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
                                className="hover:bg-surface-50/80 dark:hover:bg-surface-900/40 transition-colors align-top"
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
