import React, { useEffect } from 'react';
import { Link, useForm } from '@inertiajs/react';
import HelpdeskLayout from './Components/HelpdeskLayout';
import { loadLastKnownEmail } from './utils/helpdeskIdentityStorage';

export default function HelpdeskTracking() {
    const { data, setData, post, processing, errors } = useForm({
        no_tiket: '',
        email: '',
    });

    useEffect(() => {
        const savedEmail = loadLastKnownEmail();
        if (!savedEmail) return;
        setData((prev) => (prev.email ? prev : { ...prev, email: savedEmail }));
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/helpdesk/pencarian-tiket');
    };

    return (
        <HelpdeskLayout title="Lacak Tiket AQR">
            <section className="py-12 sm:py-16">
                <div className="container mx-auto max-w-xl px-4 sm:px-6">
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold text-xs mb-4 border border-blue-100 dark:border-blue-800">
                            Pelacakan Real-Time
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                            Lacak Status{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">
                                Tiket Anda
                            </span>
                        </h1>
                        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2">
                            Masukkan nomor tiket (angka maupun format <code className="font-mono">EMP-xxxxxx</code>) beserta email pelapor.
                        </p>
                    </div>

                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-900/5 p-6 sm:p-8">
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Nomor Tiket
                                </label>
                                <input
                                    type="text"
                                    value={data.no_tiket}
                                    onChange={(e) => setData('no_tiket', e.target.value)}
                                    placeholder="Contoh: 482910 atau EMP-123456"
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                                    required
                                />
                                {errors.no_tiket && <p className="mt-1 text-xs text-red-500">{errors.no_tiket}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                                    Email Pelapor
                                </label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    placeholder="nama@email.com"
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                                    required
                                />
                                {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/30 transition-all disabled:opacity-50"
                            >
                                {processing ? 'Mencari Tiket...' : 'Lacak Tiket'}
                            </button>
                        </form>

                        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-700 text-center">
                            <Link
                                href="/helpdesk/cek-pengirim"
                                className="text-sm font-semibold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-400"
                            >
                                Kembali ke Pusat Bantuan
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </HelpdeskLayout>
    );
}
