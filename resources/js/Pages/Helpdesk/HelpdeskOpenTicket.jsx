import React from 'react';
import { Link } from '@inertiajs/react';
import HelpdeskLayout from './Components/HelpdeskLayout';
import WargaSekolahForm from './Components/WargaSekolahForm';
import KaryawanForm from './Components/KaryawanForm';
import MasyarakatUmumForm from './Components/MasyarakatUmumForm';

const TABS = [
    { key: 'Warga Sekolah', label: 'Warga Sekolah' },
    // { key: 'Karyawan', label: 'Guru & Karyawan' },
    { key: 'Masyarakat Umum', label: 'Masyarakat Umum' },
];

export default function HelpdeskOpenTicket({ pengirim, options = [], departements = [] }) {
    return (
        <HelpdeskLayout title={`Buka Tiket - ${pengirim}`}>
            <section className="py-10 sm:py-14">
                <div className="container mx-auto max-w-5xl px-4 sm:px-6">
                    <div className="mb-6">
                        <Link
                            href="/helpdesk/cek-pengirim"
                            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-400"
                        >
                            <i className="ph ph-arrow-left"></i>
                            Kembali ke Pusat Bantuan
                        </Link>
                    </div>

                    <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-500/40 dark:border-slate-700 shadow-xl shadow-slate-500/40 overflow-hidden">
                        <div className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40">
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                                Buka Tiket{' '}
                                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">
                                    {pengirim === 'Karyawan' ? 'Guru & Karyawan' : pengirim}
                                </span>
                            </h1>
                            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
                                Lengkapi formulir berikut agar laporan Anda segera diarahkan ke tim penanggung jawab.
                            </p>

                            <div className="mt-5 flex flex-wrap gap-2">
                                {TABS.map((tab) => {
                                    const active = pengirim === tab.key;
                                    return (
                                        <Link
                                            key={tab.key}
                                            href={`/helpdesk?pengirim=${encodeURIComponent(tab.key)}`}
                                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${active
                                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-400'
                                                }`}
                                        >
                                            {tab.label}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="p-6 sm:p-8">
                            {pengirim === 'Warga Sekolah' && <WargaSekolahForm options={options} />}
                            {pengirim === 'Karyawan' && <KaryawanForm departements={departements} />}
                            {pengirim === 'Masyarakat Umum' && <MasyarakatUmumForm />}
                        </div>
                    </div>
                </div>
            </section>
        </HelpdeskLayout>
    );
}
