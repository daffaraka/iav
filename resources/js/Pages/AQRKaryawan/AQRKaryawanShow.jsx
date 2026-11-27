import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import KaryawanProgressTimeline from './Components/KaryawanProgressTimeline';
import KaryawanRatingCard from './Components/KaryawanRatingCard';

export default function AQRKaryawanShow({ auth, tiket, pics, can }) {
    const { data: updateData, setData: setUpdateData, put, processing } = useForm({
        status: tiket.status,
        pic_id: tiket.pic_id || '',
    });

    const handleUpdate = (e) => {
        e.preventDefault();
        put(`/dashboard/aqr/tiket-karyawan/${tiket.id}`, { preserveScroll: true });
    };

    const statusBadgeClass = {
        New: 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
        Proses: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
        Selesai: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
        Spam: 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400',
    }[tiket.status] || 'bg-slate-100 text-slate-700';

    return (
        <AuthenticatedLayout>
            <Head title={`Tiket ${tiket.no_tiket}`} />

            <div className="max-w-7xl mx-auto py-4 space-y-6">
                <div>
                    <Link
                        href="/dashboard/aqr/tiket-karyawan"
                        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                    >
                        <i className="ph ph-arrow-left"></i>
                        Kembali ke Daftar
                    </Link>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white dark:bg-surface-900 rounded-xl shadow-sm border border-surface-200 dark:border-surface-800 p-6">
                            <div className="flex justify-between items-start gap-4 mb-6">
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">{tiket.judul_kendala}</h3>
                                    <div className="text-sm font-mono text-brand-600 dark:text-brand-400 mt-1">
                                        {tiket.no_tiket}
                                    </div>
                                </div>
                                <span className={`px-3 py-1 text-xs font-semibold rounded-md ${statusBadgeClass}`}>
                                    {tiket.status}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 text-sm">
                                <div>
                                    <p className="text-slate-500 dark:text-slate-400">Pengirim</p>
                                    <p className="font-medium text-slate-900 dark:text-white">{tiket.user?.name || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 dark:text-slate-400">Departemen Tujuan</p>
                                    <p className="font-medium text-slate-900 dark:text-white">{tiket.departemen || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 dark:text-slate-400">Kategori Masalah</p>
                                    <p className="font-medium text-slate-900 dark:text-white">{tiket.masalah_dept || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 dark:text-slate-400">Lokasi</p>
                                    <p className="font-medium text-slate-900 dark:text-white">{tiket.lokasi_kendala || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 dark:text-slate-400">No. HP / Email</p>
                                    <p className="font-medium text-slate-900 dark:text-white">
                                        {[tiket.no_hp, tiket.email].filter(Boolean).join(' • ') || '-'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-slate-500 dark:text-slate-400">Tanggal Pengajuan</p>
                                    <p className="font-medium text-slate-900 dark:text-white">
                                        {new Date(tiket.created_at).toLocaleString('id-ID')}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <p className="text-slate-500 dark:text-slate-400 text-sm mb-2">Detail Kendala</p>
                                <div className="p-4 bg-surface-50 dark:bg-surface-800 rounded-lg text-slate-700 dark:text-slate-300 text-sm whitespace-pre-wrap">
                                    {tiket.detail_kendala}
                                </div>
                            </div>

                            {tiket.filename && (
                                <div className="mt-5">
                                    <a
                                        href={`/storage/${tiket.filename}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 px-4 py-2 border border-surface-200 dark:border-surface-700 rounded-lg text-sm font-medium text-brand-600 dark:text-brand-400 hover:bg-surface-50 dark:hover:bg-surface-800"
                                    >
                                        <i className="ph ph-paperclip"></i>
                                        Lihat Lampiran
                                    </a>
                                </div>
                            )}
                        </div>

                        <KaryawanProgressTimeline tiket={tiket} canAddProgres={can.add_progres} />
                        <KaryawanRatingCard tiket={tiket} canRate={can.rate} />
                    </div>

                    <div className="space-y-6">
                        {(can.monitor_all || tiket.pic_id === auth.user.id) && tiket.status !== 'Selesai' && (
                            <div className="bg-white dark:bg-surface-900 rounded-xl shadow-sm border border-surface-200 dark:border-surface-800 p-6">
                                <h4 className="text-base font-bold text-slate-900 dark:text-white mb-4">Pengaturan Tiket</h4>

                                <form onSubmit={handleUpdate} className="space-y-4">
                                    {can.monitor_all && (
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                Tugaskan PIC
                                            </label>
                                            <select
                                                value={updateData.pic_id}
                                                onChange={(e) => setUpdateData('pic_id', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-slate-900 dark:text-white text-sm"
                                            >
                                                <option value="">Pilih Teknisi/PIC</option>
                                                {pics?.map((p) => (
                                                    <option key={p.id} value={p.id}>
                                                        {p.name} ({p.unit || '-'}{p.kode_karyawan ? ` • ${p.kode_karyawan}` : ''})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                            Ubah Status
                                        </label>
                                        <select
                                            value={updateData.status}
                                            onChange={(e) => setUpdateData('status', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-slate-900 dark:text-white text-sm"
                                        >
                                            <option value="New">New</option>
                                            <option value="Proses">Proses</option>
                                            {(can.finish || can.monitor_all) && <option value="Selesai">Selesai</option>}
                                            {can.monitor_all && <option value="Spam">Spam</option>}
                                        </select>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="w-full px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                                    >
                                        {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                    </button>
                                </form>
                            </div>
                        )}

                        <div className="bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-800 p-6">
                            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-4">Informasi Penanganan</h4>
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-500">Admin</span>
                                    <span className="font-medium text-slate-900 dark:text-white">{tiket.admin?.name || '-'}</span>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-500">PIC / Teknisi</span>
                                    <span className="font-medium text-slate-900 dark:text-white">{tiket.pic?.name || 'Belum ada'}</span>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-500">Waktu Proses</span>
                                    <span className="font-medium text-slate-900 dark:text-white">
                                        {tiket.waktu_proses ? new Date(tiket.waktu_proses).toLocaleString('id-ID') : '-'}
                                    </span>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-500">Waktu Selesai</span>
                                    <span className="font-medium text-slate-900 dark:text-white">
                                        {tiket.waktu_close ? new Date(tiket.waktu_close).toLocaleString('id-ID') : '-'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
