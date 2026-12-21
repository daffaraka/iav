import React from 'react';
import { formatSignedScore } from './urgencyBadgeStyles';

export default function UrgencyFeatureBreakdown({
    features = [],
    nlpDetail = {},
    recommendedOptions = [],
    onPickRecommendedOption,
}) {
    return (
        <>
            <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Dekomposisi Vektor Fitur Machine Learning (xₖ ∈ [-1, +1])
                </p>
                {features.map((feat) => {
                    const val = Number(feat.value || 0);
                    const isPos = val >= 0;
                    const widthPct = `${Math.min(50, Math.abs(val) * 50)}%`;

                    return (
                        <div key={feat.key} className="space-y-1">
                            <div className="flex justify-between text-xs gap-2">
                                <span className="text-slate-600 dark:text-slate-300">
                                    {feat.label} <span className="text-[11px] text-slate-400">(w={feat.weight})</span>
                                </span>
                                <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 shrink-0">
                                    {formatSignedScore(val, 2)}
                                </span>
                            </div>
                            <div className="relative h-2 rounded-md bg-surface-100 dark:bg-surface-900 overflow-hidden">
                                <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-slate-400/70 z-10" />
                                <div
                                    className={`absolute top-0 bottom-0 ${isPos ? 'bg-rose-500' : 'bg-teal-500'}`}
                                    style={{
                                        left: isPos ? '50%' : `calc(50% - ${widthPct})`,
                                        width: widthPct,
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="pt-3 border-t border-surface-100 dark:border-slate-700 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
                    <span>
                        Cosine Darurat: <strong className="font-mono text-rose-600 dark:text-rose-400">{nlpDetail.urgent_similarity ?? 0}</strong>
                    </span>
                    <span>
                        Cosine Rutin: <strong className="font-mono text-teal-600 dark:text-teal-400">{nlpDetail.routine_similarity ?? 0}</strong>
                    </span>
                </div>

                {((nlpDetail.matched_urgent_terms?.length > 0) || (nlpDetail.matched_routine_terms?.length > 0)) && (
                    <div className="flex flex-wrap gap-1.5">
                        {(nlpDetail.matched_urgent_terms || []).map((term) => (
                            <span key={`u-${term}`} className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 font-mono text-[11px]">
                                +{term}
                            </span>
                        ))}
                        {(nlpDetail.matched_routine_terms || []).map((term) => (
                            <span key={`r-${term}`} className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-mono text-[11px]">
                                -{term}
                            </span>
                        ))}
                    </div>
                )}

                {recommendedOptions.length > 0 && (
                    <div className="pt-1">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                            Klasifikasi Terdekat AqrOption (Cosine Similarity):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {recommendedOptions.map((rec) => (
                                <button
                                    key={rec.id}
                                    type="button"
                                    onClick={() => onPickRecommendedOption?.(rec.id)}
                                    className="px-2 py-1 rounded-md bg-surface-100 hover:bg-surface-200 dark:bg-surface-900 dark:hover:bg-slate-700 border border-surface-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] transition-colors text-left"
                                >
                                    {rec.nama_option} ({rec.similarity})
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
