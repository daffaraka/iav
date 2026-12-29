import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import {
    IDENTITY_STORAGE_KEYS,
    loadSavedIdentity,
    saveIdentity,
    clearIdentity,
} from '../utils/helpdeskIdentityStorage';

const UNIT_OPTIONS = [
    { value: 'Cinere', label: 'Avicenna Cinere' },
    { value: 'Jagakarsa', label: 'Avicenna Jagakarsa' },
    { value: 'Pamulang', label: 'Avicenna Pamulang' },
    { value: 'Umum', label: 'Umum / Yayasan' },
];

export default function MasyarakatUmumForm() {
    const [isAutoFilled, setIsAutoFilled] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        pengirim: 'Masyarakat Umum',
        nama: '',
        email: '',
        no_hp: '',
        lokasi_kendala: '',
        judul_kendala: '',
        detail_kendala: '',
        choosefile: null,
    });

    useEffect(() => {
        const saved = loadSavedIdentity(IDENTITY_STORAGE_KEYS.MASYARAKAT_UMUM);
        if (!saved?.nama && !saved?.email && !saved?.no_hp) return;

        setData((prev) => ({
            ...prev,
            nama: saved.nama || '',
            email: saved.email || '',
            no_hp: saved.no_hp || '',
        }));
        setIsAutoFilled(true);
    }, []);

    const handleResetIdentity = () => {
        clearIdentity(IDENTITY_STORAGE_KEYS.MASYARAKAT_UMUM);
        setIsAutoFilled(false);
        setData((prev) => ({
            ...prev,
            nama: '',
            email: '',
            no_hp: '',
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        saveIdentity(IDENTITY_STORAGE_KEYS.MASYARAKAT_UMUM, {
            nama: data.nama,
            email: data.email,
            no_hp: data.no_hp,
        });
        post('/helpdesk/store-tiket', { forceFormData: true });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            {isAutoFilled && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-blue-50/80 dark:bg-blue-900/20 border border-blue-200/70 dark:border-blue-800/60 text-xs">
                    <span className="text-blue-700 dark:text-cyan-300 font-medium">
                        Identitas terisi otomatis dari perangkat ini.
                    </span>
                    <button
                        type="button"
                        onClick={handleResetIdentity}
                        className="font-semibold text-blue-700 dark:text-cyan-300 hover:underline"
                    >
                        Hapus data tersimpan
                    </button>
                </div>
            )}
            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nama Lengkap
                </label>
                <input
                    type="text"
                    value={data.nama}
                    onChange={(e) => setData('nama', e.target.value)}
                    placeholder="Masukkan nama lengkap Anda"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                    required
                />
                {errors.nama && <p className="mt-1 text-xs text-red-500">{errors.nama}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email</label>
                    <input
                        type="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="contoh@email.com"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                        required
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
                </div>
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Nomor HP / WhatsApp</label>
                    <input
                        type="number"
                        value={data.no_hp}
                        onChange={(e) => setData('no_hp', e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                        required
                    />
                    {errors.no_hp && <p className="mt-1 text-xs text-red-500">{errors.no_hp}</p>}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Judul Pertanyaan / Laporan</label>
                    <input
                        type="text"
                        value={data.judul_kendala}
                        onChange={(e) => setData('judul_kendala', e.target.value)}
                        placeholder="Contoh: Kritik dan saran fasilitas cabang Cinere"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                        required
                    />
                    {errors.judul_kendala && <p className="mt-1 text-xs text-red-500">{errors.judul_kendala}</p>}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Unit / Cabang Tujuan</label>
                    <select
                        value={data.lokasi_kendala}
                        onChange={(e) => setData('lokasi_kendala', e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                        required
                    >
                        <option value="">Pilih Unit</option>
                        {UNIT_OPTIONS.map((unit) => (
                            <option key={unit.value} value={unit.value}>
                                {unit.label}
                            </option>
                        ))}
                    </select>
                    {errors.lokasi_kendala && <p className="mt-1 text-xs text-red-500">{errors.lokasi_kendala}</p>}
                </div>
            </div>

            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Detail Pesan</label>
                <textarea
                    rows="4"
                    value={data.detail_kendala}
                    onChange={(e) => setData('detail_kendala', e.target.value)}
                    placeholder="Tuliskan pertanyaan, kritik, atau saran Anda..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                    required
                />
                {errors.detail_kendala && <p className="mt-1 text-xs text-red-500">{errors.detail_kendala}</p>}
            </div>

            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Lampiran (Opsional — JPG, PNG, PDF maks. 10MB)</label>
                <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={(e) => setData('choosefile', e.target.files[0] || null)}
                    className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-900/30 dark:file:text-blue-300"
                />
                {errors.choosefile && <p className="mt-1 text-xs text-red-500">{errors.choosefile}</p>}
            </div>

            <button
                type="submit"
                disabled={processing}
                className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50"
            >
                {processing ? 'Mengirim Tiket...' : 'Kirim Laporan'}
            </button>
        </form>
    );
}
