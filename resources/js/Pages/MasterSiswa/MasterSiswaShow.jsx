import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

function InfoRow({ label, value }) {
    return (
        <div className="py-2.5 border-b border-surface-100 dark:border-surface-700/70 last:border-b-0 flex flex-col sm:flex-row sm:justify-between gap-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 sm:text-right break-words">
                {value || '-'}
            </span>
        </div>
    );
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const parsed = new Date(dateString);
    if (Number.isNaN(parsed.getTime())) return dateString;
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(parsed);
}

export default function MasterSiswaShow({ siswa, canManage = false }) {
    const initials = (siswa.nama || '?')
        .split(' ')
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');

    const isActive = (siswa.status || 'Aktif').toLowerCase() === 'aktif';

    return (
        <AuthenticatedLayout>
            <Head title={`Detail Siswa - ${siswa.nama}`} />

            <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <Link
                        href="/siswa"
                        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400"
                    >
                        <i className="ph-duotone ph-arrow-left text-lg"></i>
                        Kembali ke Data Master Siswa
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                        <a
                            href={`/siswa/${siswa.id}/qrcode`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-surface-700 dark:hover:bg-surface-600 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors"
                        >
                            <i className="ph-duotone ph-qr-code text-base"></i>
                            Download QR
                        </a>
                        {canManage && (
                            <Link
                                href={`/siswa/${siswa.id}/edit`}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors"
                            >
                                <i className="ph-duotone ph-pencil-simple text-base"></i>
                                Edit Data
                            </Link>
                        )}
                    </div>
                </div>

                {/* Header Profile Card */}
                <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                    {siswa.foto ? (
                        <img
                            src={`/storage/${siswa.foto}`}
                            alt={siswa.nama}
                            className="w-20 h-20 rounded-xl object-cover border border-surface-200 dark:border-surface-700 shrink-0"
                        />
                    ) : (
                        <div className="w-20 h-20 rounded-xl bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 flex items-center justify-center text-2xl font-extrabold shrink-0">
                            {initials}
                        </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate">
                                {siswa.nama}
                            </h1>
                            <span
                                className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                    isActive
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-surface-700 dark:text-slate-300'
                                }`}
                            >
                                {siswa.status || 'Aktif'}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                            <span>NIS: <strong className="text-slate-800 dark:text-slate-200">{siswa.nis || '-'}</strong></span>
                            <span>NISN: <strong className="text-slate-800 dark:text-slate-200">{siswa.nisn || '-'}</strong></span>
                            <span>Kelas: <strong className="text-slate-800 dark:text-slate-200">{siswa.jenjang} {siswa.kelas || '-'} {siswa.sub_kelas || ''}</strong></span>
                        </div>
                    </div>
                </div>

                {/* Detail Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-3 pb-2 border-b border-surface-200 dark:border-surface-700">
                            Identitas Pribadi
                        </h2>
                        <InfoRow label="Tempat Lahir" value={siswa.tempat_lahir} />
                        <InfoRow label="Tanggal Lahir" value={formatDate(siswa.tanggal_lahir)} />
                        <InfoRow label="Jenis Kelamin" value={siswa.jenis_kelamin} />
                        <InfoRow label="Agama" value={siswa.agama} />
                        <InfoRow label="Alamat" value={siswa.alamat} />
                    </div>

                    <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-3 pb-2 border-b border-surface-200 dark:border-surface-700">
                            Data Akademik &amp; Sekolah
                        </h2>
                        <InfoRow label="Unit Sekolah" value={siswa.sekolah?.nama_sekolah} />
                        <InfoRow label="Jenjang" value={siswa.jenjang} />
                        <InfoRow label="Kelas / Sub-Kelas" value={`${siswa.kelas || '-'} ${siswa.sub_kelas || ''}`.trim()} />
                        <InfoRow label="Tahun Ajaran" value={siswa.tahun_ajaran} />
                        <InfoRow label="Angkatan" value={siswa.angkatan} />
                        <InfoRow label="Jurusan" value={siswa.jurusan} />
                        <InfoRow label="Asal Sekolah" value={siswa.asal_sekolah} />
                    </div>

                    <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-slate-800 dark:text-white mb-3 pb-2 border-b border-surface-200 dark:border-surface-700">
                            Orang Tua &amp; Kontak
                        </h2>
                        <InfoRow label="Nama Orang Tua / Wali" value={siswa.nama_orang_tua} />
                        <InfoRow label="Nama Ayah" value={siswa.nama_ayah} />
                        <InfoRow label="Nama Ibu" value={siswa.nama_ibu} />
                        <InfoRow label="No. HP / WhatsApp" value={siswa.no_hp} />
                        <InfoRow label="Email" value={siswa.email} />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
