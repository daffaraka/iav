import React from 'react';

export default function WigStatusBadge({ status }) {
    const s = String(status ?? '').trim();
    if (s === '1' || s.toLowerCase() === 'aktif') {
        return (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                Aktif
            </span>
        );
    }
    if (s === '2' || s.toLowerCase() === 'selesai') {
        return (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-1.5"></span>
                Selesai
            </span>
        );
    }
    if (s === '3' || s === '0' || s.toLowerCase() === 'tidak aktif' || s.toLowerCase() === 'nonaktif') {
        return (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5"></span>
                Tidak Aktif
            </span>
        );
    }
    return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            {status || '-'}
        </span>
    );
}
