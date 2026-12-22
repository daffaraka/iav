import React from 'react';
import { formatNumberId } from './operasionalUtils';

export default function MonitoringSummaryCards({ summary = {}, activeTableMeta = null }) {
    const cards = [
        {
            title: 'Total Tabel Modul',
            value: formatNumberId(summary.total_tables),
            subtitle: `${formatNumberId(summary.populated_tables)} terisi • ${formatNumberId(summary.empty_tables)} kosong`,
            icon: 'ph-duotone ph-database',
            accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30',
        },
        {
            title: 'Total Data Modul',
            value: formatNumberId(summary.total_rows),
            subtitle: `Terpantau: ${summary.last_checked_at || '-'}`,
            icon: 'ph-duotone ph-rows',
            accent: 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30',
        },
        {
            title: 'Modul Terpadat',
            value: summary.largest_table?.label || '-',
            subtitle: summary.largest_table
                ? `${summary.largest_table.name} (${formatNumberId(summary.largest_table.rows_count)} baris)`
                : 'Belum ada data',
            icon: 'ph-duotone ph-chart-bar',
            accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30',
        },
        {
            title: 'Tab Aktif Dipantau',
            value: activeTableMeta?.label || '-',
            subtitle: activeTableMeta
                ? `${activeTableMeta.name} • ${formatNumberId(activeTableMeta.rows_count)} baris`
                : 'Pilih tab modul di bawah',
            icon: 'ph-duotone ph-pulse',
            accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30',
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {cards.map((card) => (
                <div
                    key={card.title}
                    className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 shadow-softer flex items-start justify-between gap-3 min-w-0"
                >
                    <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {card.title}
                        </p>
                        <p className="mt-1.5 text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate tabular-nums">
                            {card.value}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                            {card.subtitle}
                        </p>
                    </div>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${card.accent}`}>
                        <i className={`${card.icon} text-xl`}></i>
                    </div>
                </div>
            ))}
        </div>
    );
}
