import React from 'react';

export default function HrisSummaryCards({ summary }) {
    const cards = [
        {
            label: 'Total Master HRIS',
            value: summary.total_hris ?? 0,
            hint: `${summary.aktif_hris ?? 0} Aktif • ${summary.non_aktif_hris ?? 0} Non-Aktif`,
            tone: 'text-blue-600 dark:text-blue-400',
        },
        {
            label: 'User IAV Tertaut',
            value: `${summary.linked_users ?? 0} / ${summary.total_users ?? 0}`,
            hint: `${summary.inactive_users ?? 0} akun dinonaktifkan`,
            tone: 'text-emerald-600 dark:text-emerald-400',
        },
        {
            label: 'Siap Import ke Users',
            value: summary.ready_to_import ?? 0,
            hint: 'Karyawan AKTIF belum punya akun',
            tone: 'text-amber-600 dark:text-amber-400',
        },
        {
            label: 'Perlu Rekonsiliasi',
            value: summary.unmatched_users ?? 0,
            hint: 'User lokal belum tertaut HRIS',
            tone: 'text-rose-600 dark:text-rose-400',
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {cards.map((card) => (
                <div
                    key={card.label}
                    className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-xl p-4 shadow-sm"
                >
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {card.label}
                    </div>
                    <div className={`mt-2 text-2xl font-bold ${card.tone}`}>{card.value}</div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{card.hint}</div>
                </div>
            ))}
        </div>
    );
}
