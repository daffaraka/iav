import React from 'react';

export default function AqrSummaryCards({ stats, canSeeNewTickets }) {
    const newCount = stats?.new ?? 0;
    const prosesCount = stats?.proses ?? 0;
    const closedCount = stats?.closed ?? 0;
    const totalCount = stats?.total ?? 0;

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mt-6">
            {canSeeNewTickets && (
                <div className="bg-white dark:bg-surface-800 p-6 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-sm relative overflow-hidden group">
                    <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/4 w-32 h-32 bg-blue-400 dark:bg-blue-400/80 rounded-full opacity-80"></div>
                    <div className="flex justify-between items-center relative z-10 h-full">
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Tiket Baru</p>
                            <h3 className="text-3xl font-bold text-slate-800 dark:text-white">{newCount}</h3>
                        </div>
                        <div className="w-12 h-12 rounded-2xl bg-blue-100/50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center relative z-10 backdrop-blur-sm">
                            <i className="ph-duotone ph-envelope-open text-2xl"></i>
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-white dark:bg-surface-800 p-6 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-sm relative overflow-hidden group">
                <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/4 w-32 h-32 bg-amber-400 dark:bg-amber-400/80 rounded-full opacity-80"></div>
                <div className="flex justify-between items-center relative z-10 h-full">
                    <div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Sedang Diproses</p>
                        <h3 className="text-3xl font-bold text-slate-800 dark:text-white">{prosesCount}</h3>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-amber-100/50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center relative z-10 backdrop-blur-sm">
                        <i className="ph-duotone ph-clock text-2xl"></i>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-surface-800 p-6 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-sm relative overflow-hidden group">
                <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/4 w-32 h-32 bg-emerald-400 dark:bg-emerald-400/80 rounded-full opacity-80"></div>
                <div className="flex justify-between items-center relative z-10 h-full">
                    <div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Tiket Selesai</p>
                        <h3 className="text-3xl font-bold text-slate-800 dark:text-white">{closedCount}</h3>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100/50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center relative z-10 backdrop-blur-sm">
                        <i className="ph-duotone ph-check-circle text-2xl"></i>
                    </div>
                </div>
            </div>

            <div className="bg-gradient-to-br from-slate-800 to-slate-900 dark:from-surface-700 dark:to-surface-800 p-6 rounded-2xl border border-slate-700 dark:border-surface-600 shadow-sm relative overflow-hidden group">
                <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/4 w-32 h-32 bg-indigo-500/30 dark:bg-indigo-400/20 rounded-full opacity-80"></div>
                <div className="flex justify-between items-center relative z-10 h-full">
                    <div>
                        <p className="text-sm font-medium text-slate-300 mb-1">Total Tiket</p>
                        <h3 className="text-3xl font-bold text-white">{totalCount}</h3>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center relative z-10 backdrop-blur-sm">
                        <i className="ph-duotone ph-ticket text-2xl"></i>
                    </div>
                </div>
            </div>
        </div>
    );
}
