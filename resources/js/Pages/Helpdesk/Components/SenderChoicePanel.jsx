import React from 'react';
import { Link } from '@inertiajs/react';

const SENDER_ROLES = [
    {
        pengirim: 'Warga Sekolah',
        title: 'Warga Sekolah',
        subtitle: 'Siswa dan orang tua/wali murid (validasi NISN).',
        badge: 'Siswa / Ortu',
        accentClass: 'hover:border-blue-500/70 dark:hover:border-blue-400/70',
        badgeClass: 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
    },
    // {
    //     pengirim: 'Karyawan',
    //     title: 'Guru & Karyawan',
    //     subtitle: 'Guru dan staf internal Avicenna (validasi Kode Karyawan / NIP).',
    //     badge: 'Internal',
    //     accentClass: 'hover:border-cyan-500/70 dark:hover:border-cyan-400/70',
    //     badgeClass: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/10 dark:text-cyan-300',
    // },
    {
        pengirim: 'Masyarakat Umum',
        title: 'Masyarakat Umum',
        subtitle: 'Calon orang tua murid, tamu, dan pertanyaan informasi PPDB.',
        badge: 'Publik',
        accentClass: 'hover:border-indigo-500/70 dark:hover:border-indigo-400/70',
        badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
    },
];

export default function SenderChoicePanel() {
    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-900/5">
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Buka Tiket Baru
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-6">
                Pilih peran Anda untuk mengisi laporan, kritik, atau permintaan layanan.
            </p>

            <div className="space-y-3.5">
                {SENDER_ROLES.map((role) => (
                    <Link
                        key={role.pengirim}
                        href={`/helpdesk?pengirim=${encodeURIComponent(role.pengirim)}`}
                        className={`group block p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 transition-all hover:shadow-md ${role.accentClass}`}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
                                        {role.title}
                                    </h3>
                                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${role.badgeClass}`}>
                                        {role.badge}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                                    {role.subtitle}
                                </p>
                            </div>
                            <i className="ph ph-arrow-right text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all mt-1"></i>
                        </div>
                    </Link>
                ))}
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
                <Link
                    href="/helpdesk/tiket/tracking"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-slate-900/15"
                >
                    Lacak Status Tiket Anda
                    <i className="ph ph-magnifying-glass"></i>
                </Link>
            </div>
        </div>
    );
}
