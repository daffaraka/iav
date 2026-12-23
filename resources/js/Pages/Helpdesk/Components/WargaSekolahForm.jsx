import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useForm } from '@inertiajs/react';
import axios from 'axios';
import SearchableSelect from '../../../Components/SearchableSelect';
import {
    IDENTITY_STORAGE_KEYS,
    loadSavedIdentity,
    saveIdentity,
    clearIdentity,
} from '../utils/helpdeskIdentityStorage';

const LOKASI_SEKOLAH = [
    'KB Avicenna Pamulang',
    'TK Avicenna Jagakarsa',
    'SD Avicenna Jagakarsa',
    'SMP Avicenna Jagakarsa',
    'SMA Avicenna Jagakarsa',
    'SD Avicenna Cinere',
    'SMP Avicenna Cinere',
    'SMA Avicenna Cinere',
];

export default function WargaSekolahForm({ options = [] }) {
    const [nisInput, setNisInput] = useState('');
    const [verifiedSiswa, setVerifiedSiswa] = useState(null);
    const [checking, setChecking] = useState(false);
    const [nisError, setNisError] = useState('');
    const [fileError, setFileError] = useState('');
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isAutoFilled, setIsAutoFilled] = useState(false);
    const fileInputRef = useRef(null);

    const { data, setData, post, processing, errors } = useForm({
        pengirim: 'Warga Sekolah',
        nis: '',
        nama: '',
        nama_orangtua: '',
        email: '',
        no_hp: '',
        judul_kendala: '',
        kendala: '',
        lokasi_kendala: '',
        detail_kendala: '',
        choosefile: null,
    });

    const selectOptions = useMemo(
        () => options.map((opt) => ({ value: opt.id, label: opt.nama_option })),
        [options]
    );

    useEffect(() => {
        const saved = loadSavedIdentity(IDENTITY_STORAGE_KEYS.WARGA_SEKOLAH);
        if (!saved?.nis) return;

        setNisInput(saved.nis);
        setVerifiedSiswa({
            nis: saved.nis,
            nama: saved.nama || '',
            nama_orang_tua: saved.nama_orangtua || '',
        });
        setData((prev) => ({
            ...prev,
            nis: saved.nis,
            nama: saved.nama || '',
            nama_orangtua: saved.nama_orangtua || '',
            email: saved.email || '',
            no_hp: saved.no_hp || '',
            lokasi_kendala: saved.lokasi_kendala || '',
        }));
        setIsAutoFilled(true);
    }, []);

    const handleVerifyNis = async (e) => {
        e.preventDefault();
        if (!nisInput.trim()) {
            setNisError('NIS harus diisi.');
            return;
        }
        setChecking(true);
        setNisError('');
        try {
            const res = await axios.post('/helpdesk/get-siswa-by-nis', { nis: nisInput.trim() });
            if (res.data?.success) {
                const siswa = res.data.data;
                const verifiedNis = nisInput.trim();
                setVerifiedSiswa(siswa);
                setIsAutoFilled(false);
                setData((prev) => {
                    const next = {
                        ...prev,
                        nis: verifiedNis,
                        nama: siswa.nama || '',
                        nama_orangtua: siswa.nama_orang_tua || '',
                    };
                    saveIdentity(IDENTITY_STORAGE_KEYS.WARGA_SEKOLAH, {
                        nis: next.nis,
                        nama: next.nama,
                        nama_orangtua: next.nama_orangtua,
                        email: next.email,
                        no_hp: next.no_hp,
                        lokasi_kendala: next.lokasi_kendala,
                    });
                    return next;
                });
            } else {
                setNisError(res.data?.message || 'NIS tidak ditemukan.');
            }
        } catch {
            setNisError('Gagal memvalidasi NIS. Silakan coba lagi.');
        } finally {
            setChecking(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setFileError('File yang diunggah harus berupa gambar (JPG, PNG, WEBP, dll).');
            setData('choosefile', null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setFileError('Ukuran gambar maksimal 10MB.');
            setData('choosefile', null);
            if (fileInputRef.current) fileInputRef.current.value = '';
            return;
        }

        setFileError('');
        setData('choosefile', file);
    };

    const handleRemoveFile = () => {
        setData('choosefile', null);
        setFileError('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    useEffect(() => {
        if (!data.choosefile) {
            setPreviewUrl(null);
            return;
        }
        const objectUrl = URL.createObjectURL(data.choosefile);
        setPreviewUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [data.choosefile]);

    const handleResetIdentity = () => {
        clearIdentity(IDENTITY_STORAGE_KEYS.WARGA_SEKOLAH);
        setVerifiedSiswa(null);
        setIsAutoFilled(false);
        setNisInput('');
        setNisError('');
        setData((prev) => ({
            ...prev,
            nis: '',
            nama: '',
            nama_orangtua: '',
            email: '',
            no_hp: '',
            lokasi_kendala: '',
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        saveIdentity(IDENTITY_STORAGE_KEYS.WARGA_SEKOLAH, {
            nis: data.nis,
            nama: data.nama,
            nama_orangtua: data.nama_orangtua,
            email: data.email,
            no_hp: data.no_hp,
            lokasi_kendala: data.lokasi_kendala,
        });
        post('/helpdesk/store-tiket', { forceFormData: true });
    };

    if (!verifiedSiswa) {
        return (
            <form onSubmit={handleVerifyNis} className="space-y-5">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        NIS (Nomor Induk Siswa)
                    </label>
                    <input
                        type="text"
                        value={nisInput}
                        onChange={(e) => setNisInput(e.target.value)}
                        placeholder="Masukkan NIS siswa..."
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        required
                    />
                    {(nisError || errors.nis) && (
                        <p className="mt-2 text-xs font-medium text-red-500">{nisError || errors.nis}</p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={checking}
                    className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50"
                >
                    {checking ? 'Memvalidasi NIS...' : 'Validasi NIS'}
                </button>
            </form>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-br from-blue-50/90 via-white to-cyan-50/50 dark:from-slate-800/90 dark:via-slate-800/70 dark:to-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                        <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                                    {data.nama}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300">
                                    <span className="text-slate-400 dark:text-slate-500 font-medium">NIS :</span>
                                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">{data.nis}</span>
                                </span>
                                {data.nama_orangtua && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300">
                                        <span className="text-slate-400 dark:text-slate-500 font-medium">Orang Tua</span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-100">{data.nama_orangtua}</span>
                                    </span>
                                )}
                            </div>
                            {isAutoFilled && (
                                <p className="text-[11px] font-medium text-blue-700/80 dark:text-cyan-300/80">
                                    Identitas terisi otomatis dari perangkat ini.
                                </p>
                            )}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleResetIdentity}
                        className="self-start sm:self-center shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold text-blue-700 dark:text-cyan-300 bg-blue-100/70 hover:bg-blue-200/70 dark:bg-blue-900/40 dark:hover:bg-blue-800/50 border border-blue-200/80 dark:border-blue-700/60 transition-colors"
                    >
                        Ganti NIS
                    </button>
                </div>
                {errors.nis && (
                    <p className="mt-3 text-xs font-medium text-red-500">{errors.nis}</p>
                )}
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

            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Judul Kritik / Saran</label>
                <input
                    type="text"
                    value={data.judul_kendala}
                    onChange={(e) => setData('judul_kendala', e.target.value)}
                    placeholder="Ringkasan singkat laporan Anda"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                    required
                />
                {errors.judul_kendala && <p className="mt-1 text-xs text-red-500">{errors.judul_kendala}</p>}
            </div>


            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Jenis Kritik &amp; Saran</label>
                <SearchableSelect
                    options={selectOptions}
                    value={data.kendala}
                    onChange={(val) => setData('kendala', val)}
                    placeholder="Cari jenis kritik/saran..."
                    error={errors.kendala}
                />
                {errors.kendala && <p className="mt-1 text-xs text-red-500">{errors.kendala}</p>}
            </div>
            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Lokasi Sekolah</label>
                <select
                    value={data.lokasi_kendala}
                    onChange={(e) => setData('lokasi_kendala', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                    required
                >
                    <option value="">Pilih Lokasi Sekolah</option>
                    {LOKASI_SEKOLAH.map((loc) => (
                        <option key={loc} value={loc}>{loc}</option>
                    ))}
                </select>
                {errors.lokasi_kendala && <p className="mt-1 text-xs text-red-500">{errors.lokasi_kendala}</p>}
            </div>


            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Detail Laporan</label>
                <textarea
                    rows="4"
                    value={data.detail_kendala}
                    onChange={(e) => setData('detail_kendala', e.target.value)}
                    placeholder="Deskripsikan detail lokasi, ruang kelas, atau kronologi..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                    required
                />
                {errors.detail_kendala && <p className="mt-1 text-xs text-red-500">{errors.detail_kendala}</p>}
            </div>

            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Lampiran Gambar (Opsional — JPG, PNG, WEBP maks. 10MB)
                </label>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="block w-full text-sm text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900/30 dark:file:text-blue-300 dark:hover:file:bg-blue-900/50 transition-colors cursor-pointer"
                />
                {(fileError || errors.choosefile) && (
                    <p className="mt-1.5 text-xs font-medium text-red-500">{fileError || errors.choosefile}</p>
                )}

                {previewUrl && data.choosefile && (
                    <div className="mt-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 space-y-2.5">
                        <div className="relative overflow-hidden rounded-lg bg-slate-200/60 dark:bg-slate-800 flex items-center justify-center max-h-60">
                            <img
                                src={previewUrl}
                                alt="Preview lampiran"
                                className="max-h-60 w-auto object-contain rounded-lg"
                            />
                        </div>
                        <div className="flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                                <p className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                                    {data.choosefile.name}
                                </p>
                                <p className="text-slate-500 dark:text-slate-400">
                                    {(data.choosefile.size / 1024 / 1024) >= 1
                                        ? `${(data.choosefile.size / 1024 / 1024).toFixed(2)} MB`
                                        : `${Math.round(data.choosefile.size / 1024)} KB`}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleRemoveFile}
                                className="shrink-0 px-3 py-1.5 rounded-lg font-semibold text-red-600 dark:text-red-400 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 border border-red-200/70 dark:border-red-800/50 transition-colors"
                            >
                                Hapus
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <button
                type="submit"
                disabled={processing}
                className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50"
            >
                {processing ? 'Mengirim Tiket...' : 'Kirim Kritik & Saran'}
            </button>
        </form>
    );
}
