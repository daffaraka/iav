import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function AQRKaryawanCreate({ auth, user, departements = [] }) {
    const activeUser = user || auth?.user;
    const defaultLocations = ['Cinere', 'Jagakarsa', 'Pamulang', 'BPS'];
    const initialUnit = defaultLocations.includes(activeUser?.unit) ? activeUser.unit : '';

    const { data, setData, post, processing, errors } = useForm({
        judul_kendala: '',
        departemen: '',
        masalah_dept: '',
        lokasi_kendala: initialUnit,
        no_hp: activeUser?.no_hp || '',
        detail_kendala: '',
        filename: null,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/dashboard/aqr/tiket-karyawan', { forceFormData: true });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Buat Tiket Karyawan" />

            <div className="max-w-4xl mx-auto py-4">
                <div className="mb-5">
                    <Link
                        href="/dashboard/aqr/tiket-karyawan"
                        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors"
                    >
                        <i className="ph ph-arrow-left"></i>
                        Kembali ke Daftar Tiket
                    </Link>
                </div>

                <div className="bg-white dark:bg-surface-900 rounded-xl shadow-sm border border-surface-200 dark:border-surface-800 overflow-hidden">
                    <div className="p-6 border-b border-surface-200 dark:border-surface-800">
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                            Form Pengaduan / Permintaan Karyawan
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Lengkapi detail kendala atau permintaan internal Anda di bawah ini.
                        </p>
                    </div>

                    <div className="p-6">
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Judul Kendala / Permintaan
                                </label>
                                <input
                                    type="text"
                                    value={data.judul_kendala}
                                    onChange={(e) => setData('judul_kendala', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-slate-900 dark:text-white focus:ring-brand-500"
                                    placeholder="Contoh: AC Ruang Guru Rusak / Reset Akun Email"
                                    required
                                />
                                {errors.judul_kendala && <p className="mt-1 text-xs text-red-500">{errors.judul_kendala}</p>}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Departemen Tujuan
                                    </label>
                                    <select
                                        value={data.departemen}
                                        onChange={(e) => setData('departemen', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-slate-900 dark:text-white focus:ring-brand-500"
                                        required
                                    >
                                        <option value="">Pilih Departemen</option>
                                        {departements.map((dept) => (
                                            <option key={dept} value={dept}>{dept}</option>
                                        ))}
                                    </select>
                                    {errors.departemen && <p className="mt-1 text-xs text-red-500">{errors.departemen}</p>}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Lokasi / Unit
                                    </label>
                                    <select
                                        value={data.lokasi_kendala}
                                        onChange={(e) => setData('lokasi_kendala', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-slate-900 dark:text-white focus:ring-brand-500"
                                        required
                                    >
                                        <option value="">Pilih Lokasi</option>
                                        {defaultLocations.map((loc) => (
                                            <option key={loc} value={loc}>{loc}</option>
                                        ))}
                                    </select>
                                    {errors.lokasi_kendala && <p className="mt-1 text-xs text-red-500">{errors.lokasi_kendala}</p>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Kategori Masalah
                                    </label>
                                    <input
                                        type="text"
                                        value={data.masalah_dept}
                                        onChange={(e) => setData('masalah_dept', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-slate-900 dark:text-white focus:ring-brand-500"
                                        placeholder="Contoh: Hardware, Jaringan, Fasilitas, HR"
                                        required
                                    />
                                    {errors.masalah_dept && <p className="mt-1 text-xs text-red-500">{errors.masalah_dept}</p>}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        No. WhatsApp / HP (Opsional)
                                    </label>
                                    <input
                                        type="tel"
                                        value={data.no_hp}
                                        onChange={(e) => setData('no_hp', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-slate-900 dark:text-white focus:ring-brand-500"
                                        placeholder="08xxxxxxxxxx"
                                    />
                                    {errors.no_hp && <p className="mt-1 text-xs text-red-500">{errors.no_hp}</p>}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Detail Kendala
                                </label>
                                <textarea
                                    value={data.detail_kendala}
                                    onChange={(e) => setData('detail_kendala', e.target.value)}
                                    rows="4"
                                    className="w-full px-4 py-2.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-slate-900 dark:text-white focus:ring-brand-500"
                                    placeholder="Jelaskan lokasi ruangan, kronologi, atau kebutuhan bantuan secara spesifik..."
                                    required
                                />
                                {errors.detail_kendala && <p className="mt-1 text-xs text-red-500">{errors.detail_kendala}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    Lampiran (Opsional — JPG, PNG, PDF maks. 10MB)
                                </label>
                                <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.pdf"
                                    onChange={(e) => setData('filename', e.target.files[0] || null)}
                                    className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 dark:file:bg-brand-500/10 dark:file:text-brand-400"
                                />
                                {errors.filename && <p className="mt-1 text-xs text-red-500">{errors.filename}</p>}
                            </div>

                            <div className="pt-3 flex justify-end">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {processing ? 'Mengirim...' : 'Kirim Tiket'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
