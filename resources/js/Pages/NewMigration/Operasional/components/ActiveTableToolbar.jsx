import React from 'react';
import clsx from 'clsx';
import { formatNumberId } from './operasionalUtils';

export default function ActiveTableToolbar({
    meta,
    search,
    onSearchChange,
    perPage,
    onPerPageChange,
    viewMode,
    onViewModeChange,
    autoMonitor,
    onToggleAutoMonitor,
    onRefresh,
    isLoading,
    selectedCount,
    onOpenBulkDelete,
    onOpenTruncate,
}) {
    if (!meta) return null;

    return (
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700/70 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            {meta.label}
                        </h2>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-slate-100 dark:bg-surface-900 text-slate-600 dark:text-slate-300">
                            {meta.name}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatNumberId(meta.rows_count)} baris • {meta.columns_count} kolom • Dimuat: {meta.fetched_at}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={onToggleAutoMonitor}
                        className={clsx(
                            'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5',
                            autoMonitor
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-700 dark:text-emerald-300'
                                : 'bg-white dark:bg-surface-900 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                        )}
                    >
                        <span
                            className={clsx(
                                'w-2 h-2 rounded-full',
                                autoMonitor ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                            )}
                        ></span>
                        {autoMonitor ? 'Live Monitor (10s)' : 'Auto Monitor'}
                    </button>

                    <button
                        type="button"
                        onClick={onRefresh}
                        disabled={isLoading}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
                    >
                        Refresh
                    </button>

                    {meta.has_primary_key && selectedCount > 0 && (
                        <button
                            type="button"
                            onClick={onOpenBulkDelete}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                        >
                            Hapus Terpilih ({selectedCount})
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onOpenTruncate}
                        disabled={meta.rows_count === 0}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        Hapus Semua Data
                    </button>
                </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-surface-900 border border-slate-200 dark:border-slate-700 self-start">
                    {[
                        { id: 'table', label: 'Tabel Data' },
                        { id: 'raw', label: 'Raw JSON' },
                    ].map((mode) => (
                        <button
                            key={mode.id}
                            type="button"
                            onClick={() => onViewModeChange(mode.id)}
                            className={clsx(
                                'px-3 py-1 rounded-md text-xs font-semibold transition-colors',
                                viewMode === mode.id
                                    ? 'bg-white dark:bg-surface-800 text-slate-900 dark:text-white shadow-sm'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            )}
                        >
                            {mode.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder={`Cari data di ${meta.label}...`}
                        className="w-full sm:w-64 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-slate-200 focus:border-brand-500 focus:ring-brand-500"
                    />

                    <select
                        value={perPage}
                        onChange={(e) => onPerPageChange(Number(e.target.value))}
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-slate-200 focus:border-brand-500 focus:ring-brand-500"
                    >
                        {[10, 15, 25, 50, 100].map((size) => (
                            <option key={size} value={size}>
                                {size} baris
                            </option>
                        ))}
                    </select>
                </div>
            </div>
        </div>
    );
}
