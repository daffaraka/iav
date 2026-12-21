import React from 'react';
import { useForm } from '@inertiajs/react';

export default function MasterSwitcherCard({ targetKepsek, config }) {
    const { data, setData, put, processing, errors } = useForm({
        target_user_id: targetKepsek?.id || '',
        is_master_active: Boolean(config?.is_master_active),
        active_from: config?.active_from || '',
        active_until: config?.active_until || '',
        notify_on_proses: config?.notify_on_proses ?? true,
        notify_on_selesai: config?.notify_on_selesai ?? true,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        put('/dashboard/aqr/auto-forward/config', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-surface-900 rounded-xl border border-surface-200 dark:border-surface-800 shadow-sm p-6 space-y-5"
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-surface-200 dark:border-surface-800">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                            Master Switcher Auto-Forward / Auto-CC
                        </h2>
                        <span
                            className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                                config?.is_effectively_active
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                                    : 'bg-slate-100 text-slate-600 dark:bg-surface-800 dark:text-slate-400'
                            }`}
                        >
                            {config?.is_effectively_active ? 'Aktif Berjalan' : 'Nonaktif'}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Aktifkan saat jadwal padat atau dinas luar. Status tiket tetap <span className="font-semibold">New</span> sampai bawahan menanggapi pertama kali.
                    </p>
                </div>

                <button
                    type="button"
                    role="switch"
                    aria-checked={data.is_master_active}
                    onClick={() => setData('is_master_active', !data.is_master_active)}
                    className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none ${
                        data.is_master_active ? 'bg-blue-600' : 'bg-slate-300 dark:bg-surface-700'
                    }`}
                >
                    <span
                        className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                            data.is_master_active ? 'translate-x-7' : 'translate-x-0'
                        }`}
                    />
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Jadwal Aktif Mulai (Opsional)
                    </label>
                    <input
                        type="date"
                        value={data.active_from}
                        onChange={(e) => setData('active_from', e.target.value)}
                        className="w-full px-3.5 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-sm text-slate-900 dark:text-white"
                    />
                    {errors.active_from && <p className="mt-1 text-xs text-red-500">{errors.active_from}</p>}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Jadwal Aktif Sampai (Opsional)
                    </label>
                    <input
                        type="date"
                        value={data.active_until}
                        onChange={(e) => setData('active_until', e.target.value)}
                        className="w-full px-3.5 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-sm text-slate-900 dark:text-white"
                    />
                    {errors.active_until && <p className="mt-1 text-xs text-red-500">{errors.active_until}</p>}
                </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div className="flex flex-wrap items-center gap-5 text-sm">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                        <input
                            type="checkbox"
                            checked={data.notify_on_proses}
                            onChange={(e) => setData('notify_on_proses', e.target.checked)}
                            className="rounded border-surface-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Notifikasi saat mulai diproses</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                        <input
                            type="checkbox"
                            checked={data.notify_on_selesai}
                            onChange={(e) => setData('notify_on_selesai', e.target.checked)}
                            className="rounded border-surface-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Notifikasi saat tiket selesai</span>
                    </label>
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                >
                    {processing ? 'Menyimpan...' : 'Simpan Pengaturan Switcher'}
                </button>
            </div>
        </form>
    );
}
