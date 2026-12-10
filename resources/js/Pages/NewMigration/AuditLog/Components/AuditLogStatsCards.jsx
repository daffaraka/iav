import React from 'react';

export default function AuditLogStatsCards({ stats }) {
    const cards = [
        {
            title: 'Aktivitas Hari Ini',
            value: stats?.today_total ?? 0,
            hint: 'Total catatan terekam hari ini',
            icon: 'ph-duotone ph-activity',
            tone: 'text-brand-600 bg-brand-50 dark:text-brand-400 dark:bg-brand-500/15',
        },
        {
            title: 'Perlu Perhatian & Kritis',
            value: stats?.attention_week ?? 0,
            hint: 'Kejadian sensitif 7 hari terakhir',
            icon: 'ph-duotone ph-warning-circle',
            tone: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-500/15',
        },
        {
            title: 'IP Unik Hari Ini',
            value: stats?.unique_ips_today ?? 0,
            hint: 'Alamat IP berbeda yang aktif',
            icon: 'ph-duotone ph-globe-hemisphere-east',
            tone: 'text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-500/15',
        },
        {
            title: 'Modul Paling Aktif',
            value: stats?.top_module_label || 'Belum Ada Data',
            hint: `${stats?.top_module_count ?? 0} aktivitas dalam 7 hari`,
            icon: 'ph-duotone ph-stack',
            tone: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/15',
            isTextValue: true,
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card) => (
                <div
                    key={card.title}
                    className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700/70 rounded-xl p-4 shadow-softer flex items-start justify-between gap-3"
                >
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {card.title}
                        </p>
                        <p
                            className={`mt-1 font-bold text-slate-900 dark:text-white truncate ${
                                card.isTextValue ? 'text-base sm:text-lg' : 'text-2xl'
                            }`}
                            title={String(card.value)}
                        >
                            {card.value}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                            {card.hint}
                        </p>
                    </div>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${card.tone}`}>
                        <i className={`${card.icon} text-xl`}></i>
                    </div>
                </div>
            ))}
        </div>
    );
}
