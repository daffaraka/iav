import React, { useMemo, useState } from 'react';
import {
    flexRender,
    getCoreRowModel,
    useReactTable,
} from '@tanstack/react-table';
import clsx from 'clsx';
import { formatNumberId, formatRawCell } from './operasionalUtils';
import TableColumnVisibilityMenu from './TableColumnVisibilityMenu';
import TablePaginationBar from './TablePaginationBar';

export default function RawDataTable({
    activeTable,
    sortBy,
    sortDir,
    onSortChange,
    onPageChange,
    selectedRowUids,
    onToggleRowSelection,
    onToggleSelectAllPage,
    onInspectRow,
    onRequestDeleteRow,
}) {
    const [columnVisibility, setColumnVisibility] = useState({});

    const meta = activeTable?.meta;
    const schemaColumns = activeTable?.columns || [];
    const rows = activeTable?.rows || [];
    const pagination = activeTable?.pagination || { current_page: 1, last_page: 1, total: 0, from: 0, to: 0 };

    const canDeleteRows = Boolean(meta?.has_primary_key);
    const primaryKeys = meta?.primary_keys || [];
    const allOnPageSelected = rows.length > 0 && rows.every((r) => selectedRowUids.includes(r.row_uid));

    const columns = useMemo(() => {
        const dynamicCols = schemaColumns.map((col) => {
            const isPk = primaryKeys.includes(col.name);
            return {
                id: col.name,
                accessorFn: (row) => row.data?.[col.name],
                header: () => (
                    <button
                        type="button"
                        onClick={() => onSortChange(col.name)}
                        className="group inline-flex items-center gap-1.5 text-left font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400"
                        title={`${col.name} (${col.type})`}
                    >
                        <span>{col.name}</span>
                        {isPk && (
                            <span className="px-1 py-0.2 rounded bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 text-[9px]">
                                PK
                            </span>
                        )}
                        <span className="text-[10px] text-slate-400">
                            {sortBy === col.name ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                        </span>
                    </button>
                ),
                cell: ({ getValue }) => {
                    const parsed = formatRawCell(getValue(), 56);
                    if (parsed.isNull) {
                        return (
                            <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-mono italic bg-slate-100 dark:bg-slate-800 text-slate-400">
                                NULL
                            </span>
                        );
                    }
                    return (
                        <span
                            className="font-mono text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap"
                            title={parsed.truncated ? parsed.full : undefined}
                        >
                            {parsed.display}
                        </span>
                    );
                },
            };
        });

        const cols = [];
        if (canDeleteRows) {
            cols.push({
                id: '_select',
                header: () => (
                    <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={(e) => onToggleSelectAllPage(e.target.checked)}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        aria-label="Pilih semua baris pada halaman ini"
                    />
                ),
                cell: ({ row }) => (
                    <input
                        type="checkbox"
                        checked={selectedRowUids.includes(row.original.row_uid)}
                        onChange={() => onToggleRowSelection(row.original.row_uid)}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        aria-label="Pilih baris"
                    />
                ),
            });
        }

        cols.push(...dynamicCols, {
            id: '_actions',
            header: () => <span className="text-[11px] font-semibold text-slate-500">Aksi</span>,
            cell: ({ row }) => (
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <button
                        type="button"
                        onClick={() => onInspectRow(row.original)}
                        className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-surface-900 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                    >
                        Raw
                    </button>
                    {canDeleteRows && (
                        <button
                            type="button"
                            onClick={() => onRequestDeleteRow(row.original)}
                            className="px-2 py-1 rounded-md text-[11px] font-semibold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 transition-colors"
                        >
                            Hapus
                        </button>
                    )}
                </div>
            ),
        });

        return cols;
    }, [schemaColumns, primaryKeys, sortBy, sortDir, canDeleteRows, allOnPageSelected, selectedRowUids]);

    const table = useReactTable({
        data: rows,
        columns,
        state: { columnVisibility },
        onColumnVisibilityChange: setColumnVisibility,
        getCoreRowModel: getCoreRowModel(),
    });

    const toggleableColumns = table
        .getAllLeafColumns()
        .filter((col) => col.id !== '_select' && col.id !== '_actions');

    return (
        <div>
            <div className="px-4 sm:px-5 py-2.5 bg-slate-50/70 dark:bg-surface-900/50 border-b border-slate-100 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    Menampilkan {formatNumberId(pagination.from)} - {formatNumberId(pagination.to)} dari {formatNumberId(pagination.total)} baris
                </span>

                <TableColumnVisibilityMenu
                    columns={toggleableColumns}
                    onResetVisibility={() => setColumnVisibility({})}
                />
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <tr
                                key={headerGroup.id}
                                className="bg-slate-100/80 dark:bg-surface-900/90 border-b border-slate-200 dark:border-slate-700"
                            >
                                {headerGroup.headers.map((header) => (
                                    <th key={header.id} className="px-3.5 py-2.5 whitespace-nowrap">
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(header.column.columnDef.header, header.getContext())}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70">
                        {table.getRowModel().rows.length > 0 ? (
                            table.getRowModel().rows.map((row) => (
                                <tr
                                    key={row.original.row_uid}
                                    className={clsx(
                                        'transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40',
                                        selectedRowUids.includes(row.original.row_uid) &&
                                            'bg-brand-50/50 dark:bg-brand-900/15'
                                    )}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <td key={cell.id} className="px-3.5 py-2.5 align-middle">
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td
                                    colSpan={Math.max(1, table.getVisibleLeafColumns().length)}
                                    className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                                >
                                    Tabel <span className="font-mono font-semibold">{meta?.name}</span> tidak memiliki baris data.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <TablePaginationBar pagination={pagination} onPageChange={onPageChange} />
        </div>
    );
}
