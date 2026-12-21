import React from 'react';
import { formatSignedScore, getLevelTheme, scoreToPercent } from './urgencyBadgeStyles';
import UrgencyFeatureBreakdown from './UrgencyFeatureBreakdown';

export default function UrgencyGaugeResultCard({ result, onPickRecommendedOption }) {
    if (!result) return null;

    const score = Number(result.urgency_score || 0);
    const levelNum = result.scale?.level || 3;
    const theme = getLevelTheme(levelNum);
    const markerLeft = `${scoreToPercent(score)}%`;

    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 p-4 sm:p-6 shadow-soft space-y-5 h-full flex flex-col justify-between">
            <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-surface-100 dark:border-slate-700 pb-4">
                    <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Hasil Pengukuran ML [-1 .. +1]
                        </span>
                        <div className="flex flex-wrap items-baseline gap-2.5 mt-1">
                            <span className={`text-3xl sm:text-4xl font-mono font-extrabold ${theme.text}`}>
                                {formatSignedScore(score, 4)}
                            </span>
                            <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${theme.badge}`}>
                                {result.scale?.label}
                            </span>
                        </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-surface-900 border border-surface-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                        Jenjang {result.jenjang}
                    </span>
                </div>

                {/* Bipolar Meter [-1 .. 0 .. +1] */}
                <div className="space-y-2 pt-1 px-1.5">
                    <div className="relative h-4 rounded-lg bg-gradient-to-r from-teal-500 via-amber-400 to-rose-600 border border-surface-200 dark:border-slate-700">
                        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-slate-900/80 dark:bg-white/90" />
                        <div
                            className="absolute -top-1.5 -bottom-1.5 w-3 -translate-x-1/2 rounded-sm bg-slate-900 dark:bg-white border-2 border-white dark:border-slate-900 shadow-md transition-all duration-300"
                            style={{ left: markerLeft }}
                            title={`Skor ML: ${formatSignedScore(score, 4)}`}
                        />
                    </div>
                    <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <span>-1.00</span>
                        <span className="truncate px-1">
                            z={formatSignedScore(result.weighted_sum || 0, 3)} → tanh({formatSignedScore(result.activated_z || 0, 3)})
                        </span>
                        <span>+1.00</span>
                    </div>
                </div>

                {/* SLA & Routing Target */}
                <div className={`p-3.5 rounded-xl border ${theme.softBg} grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs`}>
                    <div>
                        <p className="text-slate-500 dark:text-slate-400">Rekomendasi Eskalasi &amp; SLA</p>
                        <p className={`font-bold text-sm mt-0.5 ${theme.text}`}>{result.scale?.sla}</p>
                    </div>
                    <div>
                        <p className="text-slate-500 dark:text-slate-400">PIC Penanggung Jawab AQR</p>
                        <p className="font-bold text-sm text-slate-800 dark:text-white mt-0.5">
                            {result.selected_option?.kategori_pic || result.inferred_pic || 'Kepala Sekolah'}
                        </p>
                    </div>
                    <div className="sm:col-span-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                        <p className="text-slate-600 dark:text-slate-300">
                            <span className="font-semibold">Opsi Terpilih:</span>{' '}
                            {result.selected_option?.nama_option || 'Klasifikasi Teks Bebas (Tanpa Kategori Spesifik)'}
                        </p>
                    </div>
                </div>

                <UrgencyFeatureBreakdown
                    features={result.features || []}
                    nlpDetail={result.nlp_detail || {}}
                    recommendedOptions={result.recommended_options || []}
                    onPickRecommendedOption={onPickRecommendedOption}
                />
            </div>
        </div>
    );
}
