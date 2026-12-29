import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import { formatSignedScore, getLevelTheme } from '../AQR/UrgencyDemo/Components/urgencyBadgeStyles';

const PIC_OPTIONS = ['Kepala Sekolah', 'Kepala TU', 'Psikolog', 'IT', 'HRD', 'Finance', 'Sarpras', 'Lainnya'];

const SHOW_ML_URGENCY_UI = true;

function MeasurementSideCard({ measurement }) {
    if (!measurement) return null;
    const theme = getLevelTheme(measurement.scale?.level || 3);
    const stats = measurement.ticket_stats || {};

    return (
        <div className="lg:col-span-5 bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 shadow-soft p-4 sm:p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
                Pengukuran Turunan AQR Saat Ini
            </h3>
            <div className={`p-4 rounded-xl border ${theme.softBg} space-y-2`}>
                <div className="flex items-center justify-between gap-2">
                    <span className={`font-mono text-2xl font-extrabold ${theme.text}`}>
                        {formatSignedScore(measurement.urgency_score, 4)}
                    </span>
                    <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${theme.badge}`}>
                        {measurement.scale?.label}
                    </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                    Total Tiket SD–SMA: <strong>{stats.total_sd_sma ?? 0}</strong> (SD: {stats.sd_count ?? 0}, SMP: {stats.smp_count ?? 0}, SMA: {stats.sma_count ?? 0})
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    SLA Rekomendasi: <strong>{measurement.scale?.sla}</strong>
                </p>
            </div>
            <Link
                href="/dashboard/aqr/urgency-demo"
                className="inline-flex items-center text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
            >
                Buka Simulator Demo Lengkap →
            </Link>
        </div>
    );
}

export default function Edit({ aqrOption, measurement, departements = [] }) {
    const { data, setData, put, processing, errors } = useForm({
        nama_option: aqrOption.nama_option || '',
        kategori_pic: aqrOption.kategori_pic || '',
        departement_id: aqrOption.departement_id ?? '',
        is_aktif: aqrOption.is_aktif === 1 || aqrOption.is_aktif === true,
        base_urgency_weight: aqrOption.base_urgency_weight ?? 0,
        jenjang_fokus: aqrOption.jenjang_fokus || 'SD,SMP,SMA',
    });

    const submit = (e) => {
        e.preventDefault();
        put(`/aqr-option/${aqrOption.id}`);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Edit AQR Option" />

            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Edit AQR Option</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {SHOW_ML_URGENCY_UI
                            ? `Ubah opsi ${aqrOption.nama_option} & parameter urgensi`
                            : `Ubah opsi ${aqrOption.nama_option}`}
                    </p>
                </div>
                <Link
                    href="/aqr-option"
                    className="inline-flex items-center justify-center px-4 py-2 bg-surface-100 hover:bg-surface-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-sm font-semibold transition-colors self-start sm:self-auto"
                >
                    <i className="ph ph-arrow-left mr-2" />
                    Kembali
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 shadow-soft p-4 sm:p-6">
                    <form onSubmit={submit} className="space-y-5">
                        <div>
                            <label htmlFor="nama_option" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Nama Option <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                id="nama_option"
                                value={data.nama_option}
                                onChange={(e) => setData('nama_option', e.target.value)}
                                className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-slate-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-white text-sm"
                            />
                            {errors.nama_option && <p className="mt-1 text-sm text-red-500">{errors.nama_option}</p>}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="kategori_pic" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Kategori PIC <span className="text-red-500">*</span>
                                </label>
                                <select
                                    id="kategori_pic"
                                    value={data.kategori_pic}
                                    onChange={(e) => setData('kategori_pic', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-slate-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-white text-sm"
                                >
                                    <option value="">Pilih Kategori PIC</option>
                                    {PIC_OPTIONS.map((pic) => (
                                        <option key={pic} value={pic}>{pic}</option>
                                    ))}
                                </select>
                                {errors.kategori_pic && <p className="mt-1 text-sm text-red-500">{errors.kategori_pic}</p>}
                            </div>

                            <div>
                                <label htmlFor="departement_id" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Departemen BPS (Visibilitas AQR)
                                </label>
                                <select
                                    id="departement_id"
                                    value={data.departement_id}
                                    onChange={(e) => setData('departement_id', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-slate-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-white text-sm"
                                >
                                    <option value="">— Eksklusif PIC (tanpa departemen BPS) —</option>
                                    {(departements || []).map((dept) => (
                                        <option key={dept.id} value={dept.id}>{dept.nama_dept}</option>
                                    ))}
                                </select>
                                {errors.departement_id && <p className="mt-1 text-sm text-red-500">{errors.departement_id}</p>}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="jenjang_fokus" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Fokus Jenjang Sekolah
                            </label>
                            <input
                                type="text"
                                id="jenjang_fokus"
                                value={data.jenjang_fokus}
                                onChange={(e) => setData('jenjang_fokus', e.target.value)}
                                className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-slate-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-white text-sm"
                            />
                        </div>

                        {SHOW_ML_URGENCY_UI && (
                            <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/60 border border-surface-200 dark:border-slate-700 space-y-2">
                                <div className="flex justify-between text-sm font-medium">
                                    <span>Prior Bobot Urgensi Dasar [-1.00 s/d +1.00]</span>
                                    <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                                        {formatSignedScore(data.base_urgency_weight, 2)}
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="-1"
                                    max="1"
                                    step="0.02"
                                    value={data.base_urgency_weight}
                                    onChange={(e) => setData('base_urgency_weight', Number(e.target.value))}
                                    className="w-full accent-teal-600 cursor-pointer"
                                />
                                {errors.base_urgency_weight && <p className="text-xs text-red-500">{errors.base_urgency_weight}</p>}
                            </div>
                        )}

                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id="is_aktif"
                                checked={data.is_aktif}
                                onChange={(e) => setData('is_aktif', e.target.checked)}
                                className="w-5 h-5 rounded border-surface-200 dark:border-slate-600 text-brand-600"
                            />
                            <label htmlFor="is_aktif" className="ml-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Status Aktif
                            </label>
                        </div>

                        <div className="pt-2 flex items-center justify-end">
                            <button
                                type="submit"
                                disabled={processing}
                                className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                            >
                                {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </form>
                </div>

                {SHOW_ML_URGENCY_UI && <MeasurementSideCard measurement={measurement} />}
            </div>
        </AuthenticatedLayout>
    );
}
