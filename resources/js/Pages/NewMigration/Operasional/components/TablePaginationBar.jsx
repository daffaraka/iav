import React from 'react';

export default function TablePaginationBar({ pagination, onPageChange }) {
    const currentPage = pagination?.current_page || 1;
    const lastPage = pagination?.last_page || 1;

    return (
        <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
                Halaman {currentPage} dari {lastPage}
            </span>

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => onPageChange(1)}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                    Awal
                </button>
                <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => onPageChange(currentPage - 1)}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                    Sebelumnya
                </button>
                <button
                    type="button"
                    disabled={currentPage >= lastPage}
                    onClick={() => onPageChange(currentPage + 1)}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                    Berikutnya
                </button>
                <button
                    type="button"
                    disabled={currentPage >= lastPage}
                    onClick={() => onPageChange(lastPage)}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                    Akhir
                </button>
            </div>
        </div>
    );
}
