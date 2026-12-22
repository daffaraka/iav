import React, { useState } from 'react';

export default function TableColumnVisibilityMenu({ columns = [], onResetVisibility }) {
    const [open, setOpen] = useState(false);

    const visibleCount = columns.filter((col) => col.getIsVisible()).length;

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
                Kolom ({visibleCount}/{columns.length})
            </button>

            {open && (
                <div className="absolute right-0 mt-1.5 w-64 max-h-72 overflow-y-auto z-30 bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 space-y-1">
                    <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100 dark:border-slate-700 mb-1">
                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                            Visibilitas Kolom
                        </span>
                        <button
                            type="button"
                            onClick={onResetVisibility}
                            className="text-[11px] font-semibold text-brand-600 hover:underline"
                        >
                            Tampilkan Semua
                        </button>
                    </div>
                    {columns.map((col) => (
                        <label
                            key={col.id}
                            className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700/60 text-xs font-mono text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                            <input
                                type="checkbox"
                                checked={col.getIsVisible()}
                                onChange={col.getToggleVisibilityHandler()}
                                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                            />
                            <span className="truncate">{col.id}</span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}
