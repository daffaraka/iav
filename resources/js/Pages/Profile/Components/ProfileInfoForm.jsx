import React from 'react';
import { Link, useForm } from '@inertiajs/react';

const inputBase =
    'w-full px-3.5 py-2.5 rounded-lg border text-sm bg-surface-50 dark:bg-surface-900 text-slate-800 dark:text-white focus:outline-none focus:ring-2 transition-colors';

function getInputClass(hasError) {
    return `${inputBase} ${
        hasError
            ? 'border-rose-500 focus:ring-rose-500/20'
            : 'border-surface-200 dark:border-slate-700 focus:border-brand-500 focus:ring-brand-500/20'
    }`;
}

export default function ProfileInfoForm({ user, mustVerifyEmail, status }) {
    const { data, setData, patch, processing, errors, recentlySuccessful } = useForm({
        name: user.name || '',
        email: user.email || '',
        no_hp: user.no_hp || '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        patch('/profile', { preserveScroll: true });
    };

    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 shadow-softer overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-200 dark:border-slate-700 bg-surface-50/70 dark:bg-slate-800/60">
                <h2 className="text-base font-semibold text-slate-800 dark:text-white">
                    Informasi Profil
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Perbarui nama, alamat email, dan nomor telepon akun Anda.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="profile-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                            Nama Lengkap <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="profile-name"
                            type="text"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className={getInputClass(Boolean(errors.name))}
                            autoComplete="name"
                            required
                        />
                        {errors.name && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.name}</p>}
                    </div>

                    <div>
                        <label htmlFor="profile-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                            Email <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="profile-email"
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            className={getInputClass(Boolean(errors.email))}
                            autoComplete="username"
                            required
                        />
                        {errors.email && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.email}</p>}
                    </div>
                </div>

                <div className="max-w-md">
                    <label htmlFor="profile-phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                        Nomor HP <span className="text-[11px] font-normal normal-case text-slate-400">(opsional)</span>
                    </label>
                    <input
                        id="profile-phone"
                        type="text"
                        value={data.no_hp}
                        onChange={(e) => setData('no_hp', e.target.value)}
                        placeholder="Contoh: 081234567890"
                        className={getInputClass(Boolean(errors.no_hp))}
                        autoComplete="tel"
                    />
                    {errors.no_hp && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.no_hp}</p>}
                </div>

                {mustVerifyEmail && !user.email_verified_at && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
                        Alamat email Anda belum diverifikasi.{' '}
                        <Link href="/email/verification-notification" method="post" as="button" className="font-semibold underline hover:text-amber-900 dark:hover:text-amber-200">
                            Kirim ulang tautan verifikasi.
                        </Link>
                        {status === 'verification-link-sent' && (
                            <p className="mt-1 font-medium text-emerald-700 dark:text-emerald-400">
                                Tautan verifikasi baru telah dikirim ke email Anda.
                            </p>
                        )}
                    </div>
                )}

                <div className="pt-2 flex items-center gap-3">
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center justify-center px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                    >
                        {processing ? 'Menyimpan...' : 'Simpan Profil'}
                    </button>
                    {recentlySuccessful && (
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            Perubahan tersimpan.
                        </span>
                    )}
                </div>
            </form>
        </div>
    );
}
