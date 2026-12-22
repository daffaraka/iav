import React, { useMemo, useState } from 'react';
import clsx from 'clsx';
import { formatNumberId } from './operasionalUtils';

export default function TableTabSelector({
    tablesCatalog = [],
    categories = {},
    activeCategory = 'all',
    activeTableName = '',
    isLoading = false,
    onSelectCategory,
    onSelectTable,
}) {
    const [tabQuery, setTabQuery] = useState('');
    const [onlyPopulated, setOnlyPopulated] = useState(false);

    const categoryCounts = useMemo(() => {
        const counts = { all: tablesCatalog.length };
        tablesCatalog.forEach((t) => {
            counts[t.category] = (counts[t.category] || 0) + 1;
        });
        return counts;
    }, [tablesCatalog]);

    const filteredTables = useMemo(() => {
        const q = tabQuery.trim().toLowerCase();
        return tablesCatalog.filter((table) => {
            if (activeCategory !== 'all' && table.category !== activeCategory) {
                return false;
            }
            if (onlyPopulated && table.rows_count === 0) {
                return false;
            }
            if (q === '') return true;
            return table.name.toLowerCase().includes(q) || table.label.toLowerCase().includes(q);
        });
    }, [tablesCatalog, activeCategory, onlyPopulated, tabQuery]);

    return (
        <div className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 shadow-softer space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    {Object.entries(categories).map(([key, label]) => {
                        const count = categoryCounts[key] || 0;
                        if (key !== 'all' && count === 0) return null;
                        const isActive = activeCategory === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => onSelectCategory(key)}
                                className={clsx(
                                    'px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5',
                                    isActive
                                        ? 'bg-brand-600 text-white shadow-sm'
                                        : 'bg-slate-100 dark:bg-surface-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                )}
                            >
                                <span>{label}</span>
                                <span
                                    className={clsx(
                                        'px-1.5 py-0.5 rounded-md text-[10px] tabular-nums',
                                        isActive
                                            ? 'bg-white/20 text-white'
                                            : 'bg-white dark:bg-surface-800 text-slate-500 dark:text-slate-400'
                                    )}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-surface-900 border border-slate-200 dark:border-slate-700">
                        <input
                            type="checkbox"
                            checked={onlyPopulated}
                            onChange={(e) => setOnlyPopulated(e.target.checked)}
                            className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        />
                        Hanya yang ada datanya
                    </label>

                    <div className="relative w-full sm:w-56">
                        <input
                            type="text"
                            value={tabQuery}
                            onChange={(e) => setTabQuery(e.target.value)}
                            placeholder="Cari modul / tabel..."
                            className="w-full pl-3 pr-8 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-slate-200 focus:border-brand-500 focus:ring-brand-500"
                        />
                        {tabQuery && (
                            <button
                                type="button"
                                onClick={() => setTabQuery('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                                aria-label="Reset pencarian modul"
                            >
                                ×
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-700/70 pt-3">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Tab Data Modul ({filteredTables.length}) — Klik tab untuk memuat data
                    </span>
                    {isLoading && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400">
                            <span className="w-2 h-2 rounded-full bg-brand-500 animate-ping"></span>
                            Memuat...
                        </span>
                    )}
                </div>

                {filteredTables.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                        {filteredTables.map((table) => {
                            const isActive = table.name === activeTableName;
                            return (
                                <button
                                    key={table.name}
                                    type="button"
                                    onClick={() => onSelectTable(table.name)}
                                    title={`Tabel: ${table.name}`}
                                    className={clsx(
                                        'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all inline-flex items-center gap-2',
                                        isActive
                                            ? 'bg-surface-900 dark:bg-brand-600 text-white border-surface-900 dark:border-brand-600 shadow-sm font-semibold'
                                            : 'bg-slate-50 dark:bg-surface-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    )}
                                >
                                    <span>{table.label}</span>
                                    <span
                                        className={clsx(
                                            'px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums',
                                            isActive
                                                ? 'bg-white/20 text-white'
                                                : table.rows_count > 0
                                                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                                                    : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                        )}
                                    >
                                        {formatNumberId(table.rows_count)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                        Tidak ada modul yang cocok dengan filter "{tabQuery}".
                    </p>
                )}
            </div>
        </div>
    );
}
