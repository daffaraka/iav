import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';
import AuthenticatedLayout from '../../../Layouts/AuthenticatedLayout';
import HrisSummaryCards from './components/HrisSummaryCards';
import HrisDirectoryTab from './components/HrisDirectoryTab';
import HrisImportUsersTab from './components/HrisImportUsersTab';
import HrisReconcileTab from './components/HrisReconcileTab';
import HrisMappingsTab from './components/HrisMappingsTab';
import HrisSyncLogsTab from './components/HrisSyncLogsTab';

export default function HrisMasterIndex({
    summary,
    employees,
    readyToImport,
    unmatchedUsers,
    mappings,
    syncLogs,
    roles,
    departements,
    dryRunPreview,
}) {
    const [activeTab, setActiveTab] = useState('import');
    const [syncing, setSyncing] = useState(false);

    const runSync = (dryRun) => {
        if (syncing) return;
        setSyncing(true);
        router.post(
            '/master-data/hris/sync',
            { mode: 'full', dry_run: dryRun, auto_create: false },
            { preserveScroll: true, onFinish: () => setSyncing(false) },
        );
    };

    const tabs = [
        { id: 'import', label: `Siap Import ke Users (${readyToImport?.length || 0})` },
        { id: 'directory', label: `Direktori HRIS (${employees?.length || 0})` },
        { id: 'reconcile', label: `Rekonsiliasi (${unmatchedUsers?.length || 0})` },
        { id: 'mappings', label: `Mapping Unit (${mappings?.length || 0})` },
        { id: 'logs', label: 'Riwayat Sync' },
    ];

    return (
        <AuthenticatedLayout>
            <Head title="Master Data & Sinkronisasi HRIS" />

            <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto px-1 sm:px-2 xl:px-4">
                <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
                            Master Data & Sinkronisasi HRIS
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Base data kepegawaian dari REST API HRIS Avicenna yang disinkronkan ke tabel Users IAV.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href="/user"
                            className="px-3.5 py-2 rounded-lg text-sm font-semibold border border-surface-300 dark:border-surface-600 text-slate-700 dark:text-slate-200 hover:bg-surface-100 dark:hover:bg-surface-700"
                        >
                            Manajemen User
                        </Link>
                        <button
                            type="button"
                            disabled={syncing}
                            onClick={() => runSync(true)}
                            className="px-3.5 py-2 rounded-lg text-sm font-semibold bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white"
                        >
                            {syncing ? 'Memproses...' : 'Simulasi (Dry-Run)'}
                        </button>
                        <button
                            type="button"
                            disabled={syncing}
                            onClick={() => runSync(false)}
                            className="px-4 py-2 rounded-lg text-sm font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white"
                        >
                            {syncing ? 'Menarik API...' : 'Sync Sekarang dari API HRIS'}
                        </button>
                    </div>
                </div>

                <HrisSummaryCards summary={summary} />

                {dryRunPreview && (
                    <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-500/10 dark:border-amber-500/30 p-4 text-sm text-amber-900 dark:text-amber-200">
                        <div className="font-semibold mb-1">Hasil Simulasi (Dry-Run) Terbaru</div>
                        <div className="text-xs">
                            HRIS Baru: {dryRunPreview.hris_created} • HRIS Update: {dryRunPreview.hris_updated} • User Tertaut:{' '}
                            {dryRunPreview.user_matched} • User Berubah: {dryRunPreview.user_updated} • Akan Dinonaktifkan:{' '}
                            {dryRunPreview.user_deactivated} • Siap Import: {dryRunPreview.eligible_new_users?.length || 0}
                        </div>
                    </div>
                )}

                <div className="mb-4 flex flex-wrap gap-2 border-b border-surface-200 dark:border-surface-700 pb-3">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={twMerge(
                                clsx(
                                    'px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors',
                                    activeTab === tab.id
                                        ? 'bg-brand-600 text-white'
                                        : 'bg-white dark:bg-surface-800 text-slate-600 dark:text-slate-300 border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-700',
                                ),
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {activeTab === 'import' && <HrisImportUsersTab readyToImport={readyToImport} roles={roles} />}
                {activeTab === 'directory' && <HrisDirectoryTab employees={employees} />}
                {activeTab === 'reconcile' && (
                    <HrisReconcileTab unmatchedUsers={unmatchedUsers} employees={employees} />
                )}
                {activeTab === 'mappings' && (
                    <HrisMappingsTab mappings={mappings} roles={roles} departements={departements} />
                )}
                {activeTab === 'logs' && <HrisSyncLogsTab syncLogs={syncLogs} />}
            </div>
        </AuthenticatedLayout>
    );
}
