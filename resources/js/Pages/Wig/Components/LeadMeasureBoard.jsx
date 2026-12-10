import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import Skeleton from '@/Components/Skeleton';
import { ChevronDown, Plus, Target, Layers, Clock, CheckCircle2 } from 'lucide-react';

export default function LeadMeasureBoard({
    wig,
    data_lm,
    onAddTaskClick,
    onViewTasksClick
}) {
    // Track expanded state per lead measure (default: collapsed)
    const [expandedIds, setExpandedIds] = useState({});
    // Track skeleton loading transition when expanding
    const [loadingIds, setLoadingIds] = useState({});

    const toggleCollapse = (id) => {
        const isCurrentlyExpanded = !!expandedIds[id];
        if (!isCurrentlyExpanded) {
            // Trigger smooth skeleton loading animation on first expand
            setLoadingIds(prev => ({ ...prev, [id]: true }));
            setExpandedIds(prev => ({ ...prev, [id]: true }));
            setTimeout(() => {
                setLoadingIds(prev => ({ ...prev, [id]: false }));
            }, 320);
        } else {
            setExpandedIds(prev => ({ ...prev, [id]: false }));
        }
    };

    const hasAllExpanded = wig?.lead_measures?.length > 0 &&
        wig.lead_measures.every(lm => !!expandedIds[lm.id]);

    const toggleAll = () => {
        if (!wig?.lead_measures) return;
        const targetState = !hasAllExpanded;
        const newExpanded = {};
        wig.lead_measures.forEach(lm => {
            newExpanded[lm.id] = targetState;
        });
        setExpandedIds(newExpanded);
    };

    return (
        <div className="space-y-6 pt-6 border-t-2 border-slate-200 dark:border-slate-700">
            {/* Header Toolbar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        <Layers className="w-5 h-5 text-brand-500" />
                        Daftar Lead Measure
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Klik pada kartu atau tombol collapse untuk membuka matriks progres tugas bulanan
                    </p>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                    {wig?.lead_measures?.length > 0 && (
                        <button
                            type="button"
                            onClick={toggleAll}
                            className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-surface-700 rounded-xl transition-all shadow-xs"
                        >
                            {hasAllExpanded ? 'Tutup Semua' : 'Buka Semua'}
                        </button>
                    )}
                    <Link
                        href={`/wig/${wig.id}/lead-measure/create`}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-800 rounded-xl text-sm font-semibold transition-all shadow-sm"
                    >
                        <Plus className="w-4 h-4" />
                        Tambah Lead Measure
                    </Link>
                </div>
            </div>

            {/* List of Lead Measures */}
            {wig.lead_measures && wig.lead_measures.length > 0 ? (
                wig.lead_measures.map((lm) => {
                    const isExpanded = !!expandedIds[lm.id];
                    const isLoading = !!loadingIds[lm.id];
                    const lmMonths = data_lm && data_lm[lm.id] ? Object.keys(data_lm[lm.id]) : [];

                    // Calculate total tasks for this LM
                    let totalTasksCount = 0;
                    let completedTasksCount = 0;
                    if (data_lm && data_lm[lm.id]) {
                        Object.values(data_lm[lm.id]).forEach(items => {
                            if (Array.isArray(items)) {
                                totalTasksCount += items.length;
                                completedTasksCount += items.filter(t => String(t.status_tugas) === '1').length;
                            }
                        });
                    }

                    return (
                        <div
                            key={lm.id}
                            className={`bg-white dark:bg-surface-800 rounded-2xl border transition-all duration-200 overflow-hidden mb-5 ${
                                isExpanded
                                    ? 'border-brand-300/80 dark:border-brand-500/30 shadow-md ring-1 ring-brand-500/10'
                                    : 'border-surface-200 dark:border-surface-700 hover:border-slate-300 dark:hover:border-surface-600 shadow-xs'
                            }`}
                        >
                            {/* Lead Measure Header Bar (Clickable Toggle) */}
                            <div
                                onClick={() => toggleCollapse(lm.id)}
                                className="p-5 sm:p-6 flex flex-col md:flex-row justify-between md:items-center gap-4 cursor-pointer select-none group hover:bg-slate-50/60 dark:hover:bg-surface-700/40 transition-colors"
                            >
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                                        <h4 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                                            {lm.judul_lead}
                                        </h4>
                                        {/* Quick Info Badges */}
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400 border border-brand-200/80 dark:border-brand-500/20">
                                            <Target className="w-3 h-3" />
                                            {lm.target || 0} {lm.satuan || ''}
                                        </span>
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                            Bobot: {lm.bobot_persentase || 0}%
                                        </span>
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-600 dark:bg-slate-800/60 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/60 capitalize">
                                            <Clock className="w-3 h-3 text-slate-400" />
                                            {lm.frekuensi || 'Mingguan'}
                                        </span>
                                    </div>
                                    {lm.deskripsi_lead && (
                                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                                            {lm.deskripsi_lead}
                                        </p>
                                    )}
                                </div>

                                {/* Actions & Collapse Toggle Button */}
                                <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                                    {/* Task completion quick summary */}
                                    <div className="hidden sm:flex flex-col items-end text-xs mr-1">
                                        <span className="text-slate-400">Total Tugas</span>
                                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                                            <span className="text-emerald-600 dark:text-emerald-400">{completedTasksCount}</span> / {totalTasksCount}
                                        </span>
                                    </div>

                                    {/* Tambah Task Baru Button */}
                                    <button
                                        type="button"
                                        onClick={() => onAddTaskClick(lm.id)}
                                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-brand-50 text-brand-600 hover:bg-brand-100 hover:text-brand-700 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 border border-brand-200/80 dark:border-brand-800 rounded-xl text-xs font-semibold transition-all shadow-xs"
                                        title="Tambah task untuk Lead Measure ini"
                                    >
                                        <i className="ph ph-list-plus text-base"></i>
                                        <span>Tambah Task</span>
                                    </button>

                                    {/* Dedicated Toggle Collapse Button */}
                                    <button
                                        type="button"
                                        onClick={() => toggleCollapse(lm.id)}
                                        className={`p-2 rounded-xl border transition-all duration-200 flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                                            isExpanded
                                                ? 'bg-brand-500 text-white border-brand-500 shadow-sm shadow-brand-500/20 hover:bg-brand-600'
                                                : 'bg-slate-50 dark:bg-surface-700 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-surface-600 hover:bg-brand-50 hover:text-brand-600 hover:border-brand-300 dark:hover:bg-brand-500/15 dark:hover:text-brand-400 dark:hover:border-brand-500/40 shadow-xs'
                                        }`}
                                        title={isExpanded ? 'Tutup matriks task' : 'Buka matriks task'}
                                    >
                                        <span className="hidden sm:inline px-1">
                                            {isExpanded ? 'Tutup' : 'Lihat Data'}
                                        </span>
                                        <ChevronDown
                                            className={`w-4 h-4 transition-transform duration-300 ${
                                                isExpanded ? 'rotate-180' : ''
                                            }`}
                                        />
                                    </button>
                                </div>
                            </div>

                            {/* Collapsible Content Area */}
                            {isExpanded && (
                                <div className="border-t border-slate-100 dark:border-surface-700/80 bg-slate-50/40 dark:bg-surface-900/20 transition-all">
                                    {isLoading ? (
                                        /* Skeleton Style Loader when expanding */
                                        <div className="p-6 space-y-4 animate-pulse">
                                            <div className="flex items-center justify-between pb-3 border-b border-surface-200/60 dark:border-surface-700">
                                                <Skeleton width="180px" height="1.25rem" className="rounded-lg" />
                                                <Skeleton width="120px" height="1rem" className="rounded-lg" />
                                            </div>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                                                {[1, 2, 3, 4, 5, 6].map((i) => (
                                                    <div
                                                        key={i}
                                                        className="p-4 rounded-xl border border-slate-200/70 dark:border-surface-700 bg-white dark:bg-surface-800 flex flex-col items-center space-y-2.5"
                                                    >
                                                        <Skeleton width="60px" height="0.875rem" className="rounded-md" />
                                                        <Skeleton width="45px" height="1.5rem" className="rounded-md" />
                                                        <Skeleton width="75px" height="1.6rem" className="rounded-lg mt-1" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        /* Actual Data Matrix */
                                        <div className="overflow-x-auto custom-scrollbar">
                                            {lmMonths.length > 0 ? (
                                                <table className="w-full text-left text-sm whitespace-nowrap">
                                                    <thead>
                                                        <tr className="bg-slate-800 dark:bg-surface-900 text-white">
                                                            <th className="px-5 py-3.5 font-semibold text-center border-r border-slate-700 w-48 text-xs uppercase tracking-wider">
                                                                Lead Measure
                                                            </th>
                                                            {lmMonths.map(bulan => (
                                                                <th key={bulan} className="px-5 py-3.5 font-semibold text-center border-r border-slate-700 min-w-[120px] text-xs uppercase tracking-wider">
                                                                    {bulan}
                                                                </th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-surface-100 dark:divide-surface-700 bg-white dark:bg-surface-800">
                                                        <tr>
                                                            <td className="px-5 py-5 font-bold text-center border-r border-surface-100 dark:border-surface-700 text-slate-700 dark:text-slate-300">
                                                                Done / Total
                                                            </td>
                                                            {Object.entries(data_lm[lm.id] || {}).map(([bulan, items]) => {
                                                                const done = (items || []).filter(t => String(t.status_tugas) === '1').length;
                                                                const total = (items || []).length;
                                                                const isAllDone = done === total && total > 0;
                                                                return (
                                                                    <td key={bulan} className="px-5 py-5 text-center border-r border-surface-100 dark:border-surface-700">
                                                                        <div className="font-bold text-lg text-slate-800 dark:text-white mb-2.5 flex items-center justify-center gap-1">
                                                                            <span className={isAllDone ? 'text-emerald-500 flex items-center gap-0.5' : ''}>
                                                                                {isAllDone && <CheckCircle2 className="w-4 h-4 inline" />}
                                                                                {done}
                                                                            </span>
                                                                            <span className="text-slate-400">/</span>
                                                                            <span className="text-slate-500 dark:text-slate-400">{total}</span>
                                                                        </div>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => onViewTasksClick(lm.id, bulan)}
                                                                            className="px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition-colors shadow-xs hover:shadow-sm"
                                                                        >
                                                                            Lihat Task ({total})
                                                                        </button>
                                                                    </td>
                                                                );
                                                            })}
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            ) : (
                                                <div className="p-8 text-center text-slate-500 dark:text-slate-400">
                                                    <p className="text-sm">Belum ada data task bulanan untuk Lead Measure ini.</p>
                                                    <button
                                                        type="button"
                                                        onClick={() => onAddTaskClick(lm.id)}
                                                        className="mt-2 text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400 font-semibold underline"
                                                    >
                                                        + Tambah task pertama
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })
            ) : (
                <div className="p-10 text-center bg-white dark:bg-surface-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-500">
                    <Layers className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-sm font-medium">Belum ada Lead Measure pada WIG ini.</p>
                    <p className="text-xs text-slate-400 mt-1">Silakan tambahkan Lead Measure baru untuk mulai melacak tugas bulanan.</p>
                </div>
            )}
        </div>
    );
}
