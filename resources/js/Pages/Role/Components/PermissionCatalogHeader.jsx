import React from 'react';

export default function PermissionCatalogHeader({
    searchQuery,
    onSearchChange,
    onSelectAll,
    onResetAll,
}) {
    return (
        <div className="px-5 py-4 border-b border-surface-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
                <h2 className="text-base font-semibold text-slate-800 dark:text-white">
                    Hak Akses (Permissions)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    Atur akses modul dan izin operasional untuk role ini.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative sm:w-56">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <i className="ph ph-magnifying-glass text-slate-400 text-sm"></i>
                    </div>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Cari permission..."
                        className="pl-9 pr-3 py-1.5 w-full rounded-lg border border-surface-200 dark:border-slate-700 bg-surface-50 dark:bg-surface-900 text-sm text-slate-700 dark:text-slate-200 focus:border-brand-500 focus:ring-brand-500/20"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onSelectAll}
                        className="flex-1 sm:flex-initial px-3 py-1.5 text-xs font-semibold bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25 border border-brand-200 dark:border-brand-500/30 rounded-lg transition-colors"
                    >
                        Pilih Semua
                    </button>
                    <button
                        type="button"
                        onClick={onResetAll}
                        className="flex-1 sm:flex-initial px-3 py-1.5 text-xs font-semibold bg-surface-100 text-slate-700 hover:bg-surface-200 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600 border border-surface-200 dark:border-slate-600 rounded-lg transition-colors"
                    >
                        Reset
                    </button>
                </div>
            </div>
        </div>
    );
}
