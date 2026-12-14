import React from 'react';

export default function PermissionGroupHeader({
    label,
    selectedCount,
    totalCount,
    allChecked,
    onToggleAll,
}) {
    return (
        <div className="px-4 py-3 bg-surface-50 dark:bg-slate-800/80 border-b border-surface-200 dark:border-slate-700 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
                <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-100 truncate">
                    {label}
                </h3>
                <span className={`shrink-0 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                    selectedCount > 0
                        ? 'bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-500/30'
                        : 'bg-surface-100 text-slate-500 border-surface-200 dark:bg-slate-700 dark:text-slate-400 dark:border-slate-600'
                }`}>
                    {selectedCount}/{totalCount}
                </span>
            </div>

            <button
                type="button"
                onClick={onToggleAll}
                className="shrink-0 text-xs px-2.5 py-1 rounded-lg font-medium border border-surface-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-surface-100 dark:hover:bg-slate-600 transition-colors"
            >
                {allChecked ? 'Hapus Grup' : 'Pilih Grup'}
            </button>
        </div>
    );
}
