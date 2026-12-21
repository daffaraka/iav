import React from 'react';
import { formatSignedScore, getLevelTheme } from './urgencyBadgeStyles';

export default function AqrOptionUrgencyRow({ opt, onSimulateOption }) {
    const score = Number(opt.urgency_score || 0);
    const isPos = score >= 0;
    const barPct = `${Math.min(50, Math.abs(score) * 50)}%`;
    const theme = getLevelTheme(opt.scale?.level || 3);
    const stats = opt.ticket_stats || {};

    return (
        <tr className="hover:bg-surface-50/80 dark:hover:bg-slate-700/30 transition-colors">
            <td className="py-3 px-4">
                <p className="font-semibold text-slate-800 dark:text-white">{opt.nama_option}</p>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    PIC: {opt.kategori_pic} • Prior: {formatSignedScore(opt.base_urgency_weight, 2)}
                </span>
            </td>
            <td className="py-3 px-4 text-center">
                <span className="font-bold text-slate-800 dark:text-white">
                    {stats.total_sd_sma || 0}
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {stats.sd_count || 0} / {stats.smp_count || 0} / {stats.sma_count || 0}
                </p>
            </td>
            <td className="py-3 px-4 w-48">
                <div className="flex items-center justify-between text-xs font-mono font-bold mb-1">
                    <span className={theme.text}>{formatSignedScore(score, 3)}</span>
                    <span className="text-[10px] text-slate-400">open: {stats.open_count || 0}</span>
                </div>
                <div className="relative h-2 rounded-md bg-surface-100 dark:bg-surface-900 overflow-hidden">
                    <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-slate-400/70 z-10" />
                    <div
                        className={`absolute top-0 bottom-0 ${theme.bar}`}
                        style={{
                            left: isPos ? '50%' : `calc(50% - ${barPct})`,
                            width: barPct,
                        }}
                    />
                </div>
            </td>
            <td className="py-3 px-4">
                <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-bold border ${theme.badge}`}>
                    {opt.scale?.label}
                </span>
            </td>
            <td className="py-3 px-4 text-xs font-medium text-slate-600 dark:text-slate-300">
                {opt.scale?.sla}
            </td>
            <td className="py-3 px-4 text-right">
                <button
                    type="button"
                    onClick={() => onSimulateOption?.(opt)}
                    className="px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-50 hover:bg-brand-100 dark:bg-brand-900/30 dark:hover:bg-brand-900/50 text-brand-700 dark:text-brand-300 transition-colors"
                >
                    Uji Kasus
                </button>
            </td>
        </tr>
    );
}
