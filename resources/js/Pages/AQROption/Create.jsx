import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import { formatSignedScore } from '../AQR/UrgencyDemo/Components/urgencyBadgeStyles';

const PIC_OPTIONS = ['Kepala Sekolah', 'Kepala TU', 'Psikolog', 'IT', 'HRD', 'Finance', 'Sarpras', 'Lainnya'];

const SHOW_ML_URGENCY_UI = true;

function CreateOptionFields({ data, setData, errors, departements }) {
    return (
        <>
            <div>
                <label htmlFor="nama_option" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Nama Option <span className="text-red-500">*</span>
                </label>
                <input
                    type="text"
                    id="nama_option"
                    value={data.nama_option}
                    onChange={(e) => setData('nama_option', e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-lg border ${errors.nama_option ? 'border-red-500' : 'border-surface-200 dark:border-slate-600'} bg-white dark:bg-surface-900 text-slate-800 dark:text-white text-sm`}
                    placeholder="Contoh: Kerusakan Proyektor & Audio Kelas"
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
                        className={`w-full px-4 py-2.5 rounded-lg border ${errors.kategori_pic ? 'border-red-500' : 'border-surface-200 dark:border-slate-600'} bg-white dark:bg-surface-900 text-slate-800 dark:text-white text-sm`}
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
                        className={`w-full px-4 py-2.5 rounded-lg border ${errors.departement_id ? 'border-red-500' : 'border-surface-200 dark:border-slate-600'} bg-white dark:bg-surface-900 text-slate-800 dark:text-white text-sm`}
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
                    placeholder="SD,SMP,SMA"
                />
            </div>

            {SHOW_ML_URGENCY_UI && (
                <div className="p-4 rounded-xl bg-surface-50 dark:bg-surface-900/60 border border-surface-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between text-sm gap-2">
                        <label htmlFor="base_urgency_weight" className="font-medium text-slate-700 dark:text-slate-300">
                            Prior Bobot Urgensi Dasar [-1.00 s/d +1.00] (Opsional)
                        </label>
                        <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400 shrink-0">
                            {data.base_urgency_weight === '' ? 'Otomatis (Domain ML)' : formatSignedScore(data.base_urgency_weight, 2)}
                        </span>
                    </div>
                    <input
                        type="number"
                        id="base_urgency_weight"
                        min="-1"
                        max="1"
                        step="0.05"
                        value={data.base_urgency_weight}
                        onChange={(e) => setData('base_urgency_weight', e.target.value)}
                        placeholder="Kosongkan agar diestimasi otomatis dari nama & PIC"
                        className="w-full px-3.5 py-2 rounded-lg border border-surface-200 dark:border-slate-600 bg-white dark:bg-surface-900 text-sm text-slate-800 dark:text-white"
                    />
                    {errors.base_urgency_weight && <p className="text-xs text-red-500">{errors.base_urgency_weight}</p>}
                </div>
            )}
        </>
    );
}

export default function Create({ departements = [] }) {
    const { data, setData, post, processing, errors } = useForm({
        nama_option: '',
        kategori_pic: '',
        departement_id: '',
        base_urgency_weight: '',
        jenjang_fokus: 'SD,SMP,SMA',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/aqr-option');
    };

    return (
        <AuthenticatedLayout>
            <Head title="Tambah AQR Option" />

            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Tambah AQR Option</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {SHOW_ML_URGENCY_UI
                            ? 'Tambahkan opsi baru beserta prior bobot urgensi [-1 s/d +1]'
                            : 'Tambahkan opsi kategori permasalahan AQR baru'}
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

            <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 shadow-soft p-4 sm:p-6">
                <form onSubmit={submit} className="space-y-5 max-w-2xl">
                    <CreateOptionFields data={data} setData={setData} errors={errors} departements={departements} />
                    <div className="pt-2 flex items-center justify-end">
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan Option'}
                        </button>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
