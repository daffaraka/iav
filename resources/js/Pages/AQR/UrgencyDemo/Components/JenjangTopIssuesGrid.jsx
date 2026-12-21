import React from 'react';
import { formatSignedScore, getLevelTheme } from './urgencyBadgeStyles';

const JENJANG_META = {
    SD: {
        title: 'Jenjang SD',
        subtitle: 'Keamanan penjemputan, UKS/kantin, dan adaptasi perilaku dasar',
        accent: 'border-t-4 border-t-teal-500',
    },
    SMP: {
        title: 'Jenjang SMP',
        subtitle: 'Relasi sebaya, kedisiplinan tata tertib, dan fasilitas ruang kelas',
        accent: 'border-t-4 border-t-blue-500',
    },
    SMA: {
        title: 'Jenjang SMA',
        subtitle: 'KBM intensif, jaringan internet/ujian, dan layanan akademik',
        accent: 'border-t-4 border-t-amber-500',
    },
};

export default function JenjangTopIssuesGrid({ topFrequentByJenjang = {}, onSelectOptionForSim }) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {['SD', 'SMP', 'SMA'].map((jenjang) => {
                const bucket = topFrequentByJenjang[jenjang] || { total_tickets: 0, top_options: [] };
                const meta = JENJANG_META[jenjang];

                return (
                    <div
                        key={jenjang}
                        className={`bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 p-4 sm:p-5 shadow-soft ${meta.accent}`}
                    >
                        <div className="flex items-start justify-between gap-2 pb-3 border-b border-surface-100 dark:border-slate-700">
                            <div>
                                <h3 className="text-base font-bold text-slate-800 dark:text-white">{meta.title}</h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{meta.subtitle}</p>
                            </div>
                            <span className="px-2.5 py-1 rounded-md bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                                {bucket.total_tickets} tiket
                            </span>
                        </div>

                        <div className="mt-3 space-y-2.5">
                            {bucket.top_options.length > 0 ? (
                                bucket.top_options.map((opt, idx) => {
                                    const theme = getLevelTheme(opt.scale?.level || 3);
                                    return (
                                        <div
                                            key={`${jenjang}-${opt.id}`}
                                            className="p-2.5 rounded-lg bg-surface-50 dark:bg-surface-900/60 border border-surface-200/70 dark:border-slate-700 flex items-center justify-between gap-2"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                                                    {idx + 1}. {opt.nama_option}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                                        {opt.count} kasus
                                                    </span>
                                                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${theme.badge}`}>
                                                        {opt.scale?.short} ({formatSignedScore(opt.urgency_score, 2)})
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => onSelectOptionForSim?.(opt, jenjang)}
                                                className="shrink-0 px-2.5 py-1 rounded-md text-xs font-semibold bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-600 text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-900/30 transition-colors"
                                            >
                                                Uji
                                            </button>
                                        </div>
                                    );
                                })
                            ) : (
                                <p className="text-xs text-slate-500 py-4 text-center">
                                    Belum ada kasus tercatat pada jenjang {jenjang}.
                                </p>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
