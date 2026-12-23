import React from 'react';

export default function SiswaTableToolbar({
    perPage,
    onPerPageChange,
    searchText,
    onSearchChange,
    onSearchClear,
    isSearching,
}) {
    return (
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Tampilkan</span>
                <select
                    value={perPage}
                    onChange={(e) => onPerPageChange(Number(e.target.value))}
                    aria-label="Jumlah baris per halaman"
                    className="border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-lg text-xs sm:text-sm focus:ring-brand-500 focus:border-brand-500"
                >
                    {[10, 20, 50, 100].map((size) => (
                        <option key={size} value={size}>{size}</option>
                    ))}
                </select>
                <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">baris</span>
            </div>

            <div className="relative w-full sm:w-72">
                <input
                    type="text"
                    value={searchText}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Cari nama, NIS, NISN, atau email..."
                    className="w-full pl-3.5 pr-9 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                />
                <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center">
                    {isSearching ? (
                        <span
                            className="h-4 w-4 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"
                            aria-label="Mencari data siswa"
                        />
                    ) : searchText ? (
                        <button
                            type="button"
                            onClick={onSearchClear}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-md transition-colors"
                            title="Hapus pencarian"
                            aria-label="Hapus pencarian"
                        >
                            <i className="ph-duotone ph-x text-sm"></i>
                        </button>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
