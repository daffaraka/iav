import React from 'react';
import { useForm } from '@inertiajs/react';

const inputBase =
    'w-full px-3.5 py-2.5 rounded-lg border text-sm bg-surface-50 dark:bg-surface-900 text-slate-800 dark:text-white focus:outline-none focus:ring-2 transition-colors';

function getInputClass(hasError) {
    return `${inputBase} ${
        hasError
            ? 'border-rose-500 focus:ring-rose-500/20'
            : 'border-surface-200 dark:border-slate-700 focus:border-brand-500 focus:ring-brand-500/20'
    }`;
}

export default function ProfilePasswordForm() {
    const { data, setData, put, processing, errors, reset, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        put('/password', {
            errorBag: 'updatePassword',
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 shadow-softer overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-200 dark:border-slate-700 bg-surface-50/70 dark:bg-slate-800/60">
                <h2 className="text-base font-semibold text-slate-800 dark:text-white">
                    Ubah Password
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Gunakan password yang kuat dan unik untuk menjaga keamanan akun.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="max-w-md">
                    <label htmlFor="current-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        Password Saat Ini <span className="text-rose-500">*</span>
                    </label>
                    <input
                        id="current-password"
                        type="password"
                        value={data.current_password}
                        onChange={(e) => setData('current_password', e.target.value)}
                        className={getInputClass(Boolean(errors.current_password))}
                        autoComplete="current-password"
                        required
                    />
                    {errors.current_password && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.current_password}</p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="new-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                            Password Baru <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="new-password"
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className={getInputClass(Boolean(errors.password))}
                            autoComplete="new-password"
                            required
                        />
                        {errors.password && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.password}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="password-confirmation" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                            Konfirmasi Password Baru <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="password-confirmation"
                            type="password"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            className={getInputClass(Boolean(errors.password_confirmation))}
                            autoComplete="new-password"
                            required
                        />
                        {errors.password_confirmation && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.password_confirmation}</p>
                        )}
                    </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center justify-center px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                    >
                        {processing ? 'Menyimpan...' : 'Perbarui Password'}
                    </button>
                    {recentlySuccessful && (
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            Password diperbarui.
                        </span>
                    )}
                </div>
            </form>
        </div>
    );
}
