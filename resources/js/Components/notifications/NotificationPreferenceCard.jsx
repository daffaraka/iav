import React from 'react';
import { useForm } from '@inertiajs/react';

function ChannelToggle({ label, checked, onChange }) {
    return (
        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none py-1">
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500/40 ${
                    checked ? 'bg-brand-600' : 'bg-slate-200 dark:bg-surface-700'
                }`}
            >
                <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                        checked ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
            </button>
            <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                {label}
            </span>
        </label>
    );
}

export default function NotificationPreferenceCard({ initialPreferences = [] }) {
    const { data, setData, put, processing } = useForm({
        preferences: initialPreferences,
    });

    const toggleChannel = (index, field, value) => {
        const updated = data.preferences.map((item, idx) =>
            idx === index ? { ...item, [field]: value } : item
        );
        setData('preferences', updated);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        put('/notifications/preferences', { preserveScroll: true });
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-surface-800 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-soft overflow-hidden"
        >
            <div className="p-5 sm:p-6 border-b border-surface-100 dark:border-surface-700">
                <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white">
                    Preferensi Kanal Notifikasi
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Atur jenis notifikasi yang ingin Anda terima melalui aplikasi maupun email.
                </p>
            </div>

            <div className="divide-y divide-surface-100 dark:divide-surface-700">
                {data.preferences.map((pref, index) => (
                    <div
                        key={pref.category}
                        className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                        <div className="max-w-xl">
                            <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                {pref.label}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                {pref.description}
                            </p>
                        </div>

                        <div className="flex items-center gap-6 shrink-0">
                            <ChannelToggle
                                label="In-App"
                                checked={Boolean(pref.channel_database)}
                                onChange={(val) => toggleChannel(index, 'channel_database', val)}
                            />
                            <ChannelToggle
                                label="Email"
                                checked={Boolean(pref.channel_mail)}
                                onChange={(val) => toggleChannel(index, 'channel_mail', val)}
                            />
                        </div>
                    </div>
                ))}
            </div>

            <div className="px-5 sm:px-6 py-4 bg-surface-50 dark:bg-surface-900/50 border-t border-surface-100 dark:border-surface-700 flex justify-end">
                <button
                    type="submit"
                    disabled={processing}
                    className="w-full sm:w-auto px-5 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
                >
                    {processing ? 'Menyimpan...' : 'Simpan Preferensi'}
                </button>
            </div>
        </form>
    );
}
