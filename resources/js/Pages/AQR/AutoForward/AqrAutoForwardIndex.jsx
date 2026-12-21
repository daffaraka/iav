import React from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import MasterSwitcherCard from './Components/MasterSwitcherCard';
import DelegationRulesTable from './Components/DelegationRulesTable';

export default function AqrAutoForwardIndex({
    isSuperAdmin,
    kepsekList = [],
    targetKepsek,
    config,
    rules = [],
    subordinates = [],
}) {
    const handlePrincipalChange = (e) => {
        router.get('/dashboard/aqr/auto-forward', { kepsek_id: e.target.value }, { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Switcher Auto-Forward AQR" />

            <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Switcher Auto-Forward &amp; Auto-CC
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Atur delegasi otomatis tiket AQR ke bawahan sesuai permasalahan saat jadwal Kepala Sekolah padat.
                        </p>
                    </div>

                    {isSuperAdmin && kepsekList.length > 0 && (
                        <div className="flex items-center gap-2.5">
                            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                Kepala Sekolah:
                            </label>
                            <select
                                value={targetKepsek?.id || ''}
                                onChange={handlePrincipalChange}
                                className="px-3.5 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-sm font-medium text-slate-800 dark:text-white"
                            >
                                {kepsekList.map((ks) => (
                                    <option key={ks.id} value={ks.id}>
                                        {ks.name} ({ks.jenjang} {ks.unit})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {!targetKepsek ? (
                    <div className="bg-white dark:bg-surface-900 rounded-xl border border-surface-200 dark:border-surface-800 p-8 text-center text-sm text-slate-500">
                        Belum ada akun dengan role Kepala Sekolah yang terdaftar.
                    </div>
                ) : (
                    <>
                        <div className="px-4 py-3 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/20 text-xs text-blue-800 dark:text-blue-300 flex flex-wrap items-center justify-between gap-2">
                            <span>
                                Konfigurasi aktif untuk: <strong>{targetKepsek.name}</strong> ({targetKepsek.jenjang || '-'} {targetKepsek.unit || '-'})
                            </span>
                            <span>
                                Kandidat bawahan tersedia: <strong>{subordinates.length} pegawai</strong>
                            </span>
                        </div>

                        <MasterSwitcherCard
                            key={`cfg-${targetKepsek.id}`}
                            targetKepsek={targetKepsek}
                            config={config}
                        />

                        <DelegationRulesTable
                            key={`rules-${targetKepsek.id}`}
                            targetKepsek={targetKepsek}
                            initialRules={rules}
                            subordinates={subordinates}
                        />
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
