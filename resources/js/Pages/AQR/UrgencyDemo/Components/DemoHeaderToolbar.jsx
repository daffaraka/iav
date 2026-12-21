import React from 'react';
import { Link } from '@inertiajs/react';

const JENJANG_TABS = [
    { key: 'ALL', label: 'Semua (SD – SMA)' },
    { key: 'SD', label: 'SD' },
    { key: 'SMP', label: 'SMP' },
    { key: 'SMA', label: 'SMA' },
];

export default function DemoHeaderToolbar({
    selectedJenjang = 'ALL',
    canManageOptions = false,
    syncing = false,
    onChangeJenjang,
    onSyncDatabase,
}) {
    return (
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 p-4 sm:p-6 shadow-soft">
            <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 text-xs font-bold">
                    <i className="ph-duotone ph-pulse text-sm" />
                    <span>AQR Machine Learning Urgency Measurement</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white tracking-tight">
                    Demo Pengukuran Urgensi Masalah Sekolah (SD – SMA)
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Pengukuran turunan data <code className="font-mono">AqrOption</code> &amp; tiket AQR menggunakan TF-IDF Cosine Polarity dan aktivasi margin <code className="font-mono">tanh</code> pada skala [-1, +1].
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap p-1 rounded-lg bg-surface-100 dark:bg-surface-900 border border-surface-200 dark:border-slate-700">
                    {JENJANG_TABS.map((tab) => {
                        const active = selectedJenjang === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => onChangeJenjang(tab.key)}
                                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                                    active
                                        ? 'bg-brand-600 text-white shadow-sm'
                                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {canManageOptions && (
                    <>
                        <button
                            type="button"
                            onClick={onSyncDatabase}
                            disabled={syncing}
                            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                            {syncing ? 'Menyinkronkan...' : 'Sinkronkan Skor ke DB'}
                        </button>
                        <Link
                            href="/aqr-option"
                            className="px-3.5 py-2 rounded-lg border border-surface-200 dark:border-slate-600 bg-surface-50 hover:bg-surface-100 dark:bg-surface-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                        >
                            Data AQR Option
                        </Link>
                    </>
                )}
            </div>
        </div>
    );
}
