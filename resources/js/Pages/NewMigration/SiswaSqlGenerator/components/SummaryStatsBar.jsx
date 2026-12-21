import React from 'react';

export default function SummaryStatsBar({ summary }) {
    const counts = summary?.counts;
    if (!counts) return null;

    const gender = summary?.gender_totals || { L: 0, P: 0, unclassified: 0 };
    const tabCount = summary?.tab_count ?? 1;

    const cards = [
        {
            label: `Total Siswa (${tabCount} Tab)`,
            value: counts.total.toLocaleString('id-ID'),
            desc: `L: ${gender.L} • P: ${gender.P}${gender.unclassified > 0 ? ` • Non-L/P: ${gender.unclassified}` : ''}`,
            tone: 'text-slate-900 dark:text-white',
            badge: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200',
        },
        {
            label: 'Valid & Bersih',
            value: counts.clean.toLocaleString('id-ID'),
            desc: 'Sesuai standar tanpa koreksi',
            tone: 'text-emerald-600 dark:text-emerald-400',
            badge: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
        },
        {
            label: 'Diperbaiki Otomatis',
            value: counts.fixed.toLocaleString('id-ID'),
            desc: 'Gender, tanggal, HP, atau kelas dirapikan',
            tone: 'text-brand-600 dark:text-brand-400',
            badge: 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300',
        },
        {
            label: 'Warning / Error',
            value: `${counts.warning} / ${counts.error}`,
            desc: 'Perlu dicek sebelum eksekusi SQL',
            tone: counts.error > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400',
            badge: counts.error > 0
                ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300'
                : 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card) => (
                <div
                    key={card.label}
                    className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 shadow-softer"
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {card.label}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${card.badge}`}>
                            Audit
                        </span>
                    </div>
                    <p className={`text-2xl font-bold mt-2 tracking-tight ${card.tone}`}>
                        {card.value}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {card.desc}
                    </p>
                </div>
            ))}
        </div>
    );
}
