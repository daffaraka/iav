import React from 'react';
import { Target } from 'lucide-react';

export default function WigMetricCards({ totalWigs = 0, activeWigs = 0, averageProgress = 0 }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-6 border border-slate-200 dark:border-slate-700">
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Total WIG</div>
                <div className="text-3xl font-bold text-slate-900 dark:text-white">{totalWigs}</div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-6 border border-slate-200 dark:border-slate-700">
                <div className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">WIG Aktif</div>
                <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{activeWigs}</div>
            </div>
            <div className="bg-gradient-to-br from-brand-500 to-teal-700 rounded-2xl shadow-sm p-6 text-white relative overflow-hidden">
                <div className="absolute right-0 bottom-0 opacity-15">
                    <Target className="w-24 h-24 -mr-4 -mb-4" />
                </div>
                <div className="text-teal-100 text-sm font-medium mb-1 relative z-10">Rata-rata Progress</div>
                <div className="text-3xl font-bold relative z-10">{averageProgress}%</div>
            </div>
        </div>
    );
}
