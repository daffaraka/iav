import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import axios from 'axios';
import {
    IDENTITY_STORAGE_KEYS,
    loadSavedIdentity,
    saveIdentity,
    clearIdentity,
} from '../utils/helpdeskIdentityStorage';

const LOKASI_UNITS = ['Cinere', 'Jagakarsa', 'Pamulang', 'BPS'];

export default function KaryawanForm({ departements = [] }) {
    const [kodeInput, setKodeInput] = useState('');
    const [verifiedEmployee, setVerifiedEmployee] = useState(null);
    const [checking, setChecking] = useState(false);
    const [kodeError, setKodeError] = useState('');
    const [isAutoFilled, setIsAutoFilled] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        pengirim: 'Karyawan',
        kode_karyawan: '',
        email: '',
        no_hp: '',
        judul_kendala: '',
        departemen: '',
        masalah_dept: '',
        lokasi_kendala: '',
        detail_kendala: '',
        choosefile: null,
    });

    useEffect(() => {
        const saved = loadSavedIdentity(IDENTITY_STORAGE_KEYS.KARYAWAN);
        if (!saved?.kode_karyawan) return;

        setKodeInput(saved.kode_karyawan);
        setVerifiedEmployee({
            kode_karyawan: saved.kode_karyawan,
            name: saved.name || '',
            jabatan: saved.jabatan || '',
            unit: saved.unit || '',
        });
        setData((prev) => ({
            ...prev,
            kode_karyawan: saved.kode_karyawan,
            email: saved.email || '',
            no_hp: saved.no_hp || '',
            lokasi_kendala: saved.lokasi_kendala || '',
        }));
        setIsAutoFilled(true);
    }, []);

    const handleVerifyKode = async (e) => {
        e.preventDefault();
        if (!kodeInput.trim()) {
            setKodeError('Kode Karyawan atau NIP harus diisi.');
            return;
        }
        setChecking(true);
        setKodeError('');
        try {
            const res = await axios.post('/helpdesk/get-karyawan-by-kode', {
                kode_karyawan: kodeInput.trim(),
            });
            if (res.data?.success) {
                const emp = res.data.data;
                const lokasi = LOKASI_UNITS.includes(emp.unit) ? emp.unit : '';
                const kode = emp.kode_karyawan || kodeInput.trim();
                setVerifiedEmployee(emp);
                setIsAutoFilled(false);
                setData((prev) => {
                    const next = {
                        ...prev,
                        kode_karyawan: kode,
                        email: emp.email || '',
                        no_hp: emp.no_hp || '',
                        lokasi_kendala: lokasi,
                    };
                    saveIdentity(IDENTITY_STORAGE_KEYS.KARYAWAN, {
                        kode_karyawan: next.kode_karyawan,
                        name: emp.name || '',
                        jabatan: emp.jabatan || '',
                        unit: emp.unit || '',
                        email: next.email,
                        no_hp: next.no_hp,
                        lokasi_kendala: next.lokasi_kendala,
                    });
                    return next;
                });
            } else {
                setKodeError(res.data?.message || 'Kode karyawan tidak ditemukan.');
            }
        } catch {
            setKodeError('Terjadi kesalahan saat memvalidasi kode karyawan.');
        } finally {
            setChecking(false);
        }
    };

    const handleResetIdentity = () => {
        clearIdentity(IDENTITY_STORAGE_KEYS.KARYAWAN);
        setVerifiedEmployee(null);
        setIsAutoFilled(false);
        setKodeInput('');
        setKodeError('');
        setData((prev) => ({
            ...prev,
            kode_karyawan: '',
            email: '',
            no_hp: '',
            lokasi_kendala: '',
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        saveIdentity(IDENTITY_STORAGE_KEYS.KARYAWAN, {
            kode_karyawan: data.kode_karyawan,
            name: verifiedEmployee?.name || '',
            jabatan: verifiedEmployee?.jabatan || '',
            unit: verifiedEmployee?.unit || '',
            email: data.email,
            no_hp: data.no_hp,
            lokasi_kendala: data.lokasi_kendala,
        });
        post('/helpdesk/store-tiket', { forceFormData: true });
    };

    if (!verifiedEmployee) {
        return (
            <form onSubmit={handleVerifyKode} className="space-y-5">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Kode Karyawan atau NIP
                    </label>
                    <input
                        type="text"
                        value={kodeInput}
                        onChange={(e) => setKodeInput(e.target.value)}
                        placeholder="Contoh: AVI-0217, BPS-0004, atau PK-AVI-0526"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        required
                    />
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        Format dengan atau tanpa spasi/tanda hubung akan dikenali otomatis.
                    </p>
                    {kodeError && <p className="mt-2 text-xs font-medium text-red-500">{kodeError}</p>}
                </div>

                <button
                    type="submit"
                    disabled={checking}
                    className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50"
                >
                    {checking ? 'Memvalidasi Data Pegawai...' : 'Validasi Kode Karyawan'}
                </button>
            </form>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="p-4 rounded-xl bg-cyan-50/70 dark:bg-cyan-900/20 border border-cyan-200/70 dark:border-cyan-800 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm">
                    <p className="font-bold text-slate-900 dark:text-white">{verifiedEmployee.name}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-mono">{verifiedEmployee.kode_karyawan}</span>
                        {verifiedEmployee.jabatan ? ` • ${verifiedEmployee.jabatan}` : ''}
                        {verifiedEmployee.unit ? ` • ${verifiedEmployee.unit}` : ''}
                    </p>
                    {isAutoFilled && (
                        <p className="mt-1 text-[11px] font-medium text-blue-700/80 dark:text-cyan-300/80">
                            Identitas terisi otomatis dari perangkat ini.
                        </p>
                    )}
                </div>
                <button
                    type="button"
                    onClick={handleResetIdentity}
                    className="text-xs font-bold text-blue-600 dark:text-cyan-400 hover:underline"
                >
                    Ganti Pegawai
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Email Aktif (untuk Tracking)
                    </label>
                    <input
                        type="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="nama@sekolah-avicenna.sch.id"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                        required
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
                </div>
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Nomor HP / WhatsApp
                    </label>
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
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Judul Kendala / Permintaan
                </label>
                <input
                    type="text"
                    value={data.judul_kendala}
                    onChange={(e) => setData('judul_kendala', e.target.value)}
                    placeholder="Contoh: Proyektor Ruang Kelas 5A Tidak Menyala"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                    required
                />
                {errors.judul_kendala && <p className="mt-1 text-xs text-red-500">{errors.judul_kendala}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Departemen Tujuan
                    </label>
                    <select
                        value={data.departemen}
                        onChange={(e) => setData('departemen', e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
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
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Lokasi / Unit
                    </label>
                    <select
                        value={data.lokasi_kendala}
                        onChange={(e) => setData('lokasi_kendala', e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                        required
                    >
                        <option value="">Pilih Lokasi</option>
                        {LOKASI_UNITS.map((unit) => (
                            <option key={unit} value={unit}>{unit}</option>
                        ))}
                    </select>
                    {errors.lokasi_kendala && <p className="mt-1 text-xs text-red-500">{errors.lokasi_kendala}</p>}
                </div>
            </div>

            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Kategori Masalah
                </label>
                <input
                    type="text"
                    value={data.masalah_dept}
                    onChange={(e) => setData('masalah_dept', e.target.value)}
                    placeholder="Contoh: Fasilitas Kelas, Jaringan WiFi, Akun, Administrasi"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                    required
                />
                {errors.masalah_dept && <p className="mt-1 text-xs text-red-500">{errors.masalah_dept}</p>}
            </div>

            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Detail Kendala
                </label>
                <textarea
                    rows="4"
                    value={data.detail_kendala}
                    onChange={(e) => setData('detail_kendala', e.target.value)}
                    placeholder="Jelaskan lokasi ruangan dan kronologi kendala secara rinci..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                    required
                />
                {errors.detail_kendala && <p className="mt-1 text-xs text-red-500">{errors.detail_kendala}</p>}
            </div>

            <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Lampiran (Opsional — JPG, PNG, PDF maks. 10MB)
                </label>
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
                {processing ? 'Mengirim Tiket...' : 'Kirim Tiket Karyawan'}
            </button>
        </form>
    );
}
