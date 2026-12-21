import React from 'react';
import { formatSignedScore, getLevelTheme } from './urgencyBadgeStyles';

function UrgencySummaryMetrics({ summary, selectedJenjang = 'ALL' }) {
    if (!summary) return null;

    const scopeLabel = selectedJenjang === 'ALL' ? 'SD–SMA' : selectedJenjang;
    const mostFreq = summary.most_frequent_option;
    const mostCrit = summary.most_critical_option;

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900/70 border border-surface-200 dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Tiket AQR ({scopeLabel})</p>
                <p className="text-xl font-bold text-slate-800 dark:text-white mt-0.5">
                    {summary.total_tickets_sd_sma} <span className="text-xs font-normal text-slate-500">laporan</span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {selectedJenjang === 'ALL'
                        ? `SD: ${summary.sd_tickets} • SMP: ${summary.smp_tickets} • SMA: ${summary.sma_tickets}`
                        : `Filter fokus jenjang ${selectedJenjang}`}
                </p>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900/70 border border-surface-200 dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata Skor Urgensi Opsi</p>
                <p className="text-xl font-mono font-bold text-slate-800 dark:text-white mt-0.5">
                    {formatSignedScore(summary.avg_urgency_score, 3)}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Dari {summary.total_options} kategori AqrOption aktif
                </p>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900/70 border border-surface-200 dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400">Masalah Tersering ({scopeLabel})</p>
                <p className="text-sm font-bold text-slate-800 dark:text-white mt-0.5 line-clamp-1">
                    {mostFreq?.nama_option || 'Belum ada laporan tiket'}
                </p>
                <p className="text-[11px] text-brand-600 dark:text-brand-400 font-semibold mt-1">
                    {mostFreq ? `${mostFreq.count} tiket (${formatSignedScore(mostFreq.urgency_score, 2)})` : '0 tiket tercatat'}
                </p>
            </div>
            <div className="p-3.5 rounded-xl bg-surface-50 dark:bg-surface-900/70 border border-surface-200 dark:border-slate-700">
                <p className="text-xs text-slate-500 dark:text-slate-400">Urgensi Tertinggi Saat Ini</p>
                <p className="text-sm font-bold text-slate-800 dark:text-white mt-0.5 line-clamp-1">
                    {mostCrit?.nama_option || 'Belum tersedia'}
                </p>
                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold mt-1">
                    {mostCrit ? `Skor ${formatSignedScore(mostCrit.urgency_score, 3)} (${mostCrit.level_label})` : '-'}
                </p>
            </div>
        </div>
    );
}

export default function UrgencyScaleBanner({
    selectedJenjang = 'ALL',
    levelDistribution = [],
    summary,
    modelMetadata,
}) {
    return (
        <section className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 p-4 sm:p-6 shadow-soft space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-surface-100 dark:border-slate-700 pb-4">
                <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white">
                        Skala Level Urgensi Masalah Berbasis Machine Learning [-1.00 s/d +1.00]
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Titik <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">0.000</span> menjadi hyperplane pemisah antara masalah rutin/administratif (&lt; 0) dan masalah eskalasi operasional/keselamatan (&ge; 0).
                    </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-surface-900 border border-surface-200 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-300 self-start lg:self-auto">
                    <span>{modelMetadata?.formula || 'U = tanh(1.75 × ∑ wₖ·xₖ)'}</span>
                </div>
            </div>

            <div className="space-y-2">
                <div className="flex justify-between text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                    <span>-1.00 (Rutin / Administratif)</span>
                    <span>0.00 (Batas Netral)</span>
                    <span>+1.00 (Darurat / Kritis)</span>
                </div>
                <div className="relative h-3.5 w-full rounded-lg overflow-hidden flex border border-surface-200 dark:border-slate-700">
                    <div className="h-full bg-teal-500/85" style={{ width: '27.5%' }} title="Level 1 [-1.00 s/d -0.45)" />
                    <div className="h-full bg-sky-500/85" style={{ width: '22.5%' }} title="Level 2 [-0.45 s/d 0.00)" />
                    <div className="h-full bg-amber-500/85" style={{ width: '20%' }} title="Level 3 [0.00 s/d +0.40)" />
                    <div className="h-full bg-orange-500/90" style={{ width: '16%' }} title="Level 4 [+0.40 s/d +0.72)" />
                    <div className="h-full bg-rose-600/90" style={{ width: '14%' }} title="Level 5 [+0.72 s/d +1.00]" />
                    <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-slate-900 dark:bg-white" title="Hyperplane 0.00" />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {levelDistribution.map((lvl) => {
                    const theme = getLevelTheme(lvl.level);
                    return (
                        <div
                            key={lvl.code}
                            className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${theme.softBg}`}
                        >
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-bold border ${theme.badge}`}>
                                        {lvl.label}
                                    </span>
                                    <span className="text-lg font-extrabold text-slate-800 dark:text-white">
                                        {lvl.count ?? 0}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                                    Rentang: [{formatSignedScore(lvl.min, 2)} s/d {formatSignedScore(lvl.max, 2)}]
                                </p>
                                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                    {lvl.description}
                                </p>
                            </div>
                            <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                                <span className="text-slate-500 dark:text-slate-400">Target SLA</span>
                                <span className={`font-semibold ${theme.text}`}>{lvl.sla}</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <UrgencySummaryMetrics summary={summary} selectedJenjang={selectedJenjang} />
        </section>
    );
}
