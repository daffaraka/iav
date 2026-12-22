import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { IdentitySection, AcademicSection, ParentContactSection } from './Components/SiswaFormSections';

export default function MasterSiswaEdit({ siswa, sekolahs = [] }) {
    const { data, setData, post, processing, errors } = useForm({
        _method: 'PUT',
        nama: siswa.nama || '',
        nisn: siswa.nisn || '',
        nis: siswa.nis || '',
        nama_orang_tua: siswa.nama_orang_tua || '',
        nama_ayah: siswa.nama_ayah || '',
        nama_ibu: siswa.nama_ibu || '',
        tempat_lahir: siswa.tempat_lahir || '',
        tanggal_lahir: siswa.tanggal_lahir ? String(siswa.tanggal_lahir).slice(0, 10) : '',
        jenis_kelamin: siswa.jenis_kelamin || 'Laki-laki',
        agama: siswa.agama || '',
        alamat: siswa.alamat || '',
        no_hp: siswa.no_hp || '',
        email: siswa.email || '',
        tahun_ajaran: siswa.tahun_ajaran || '',
        jenjang: siswa.jenjang || 'SD',
        kelas: siswa.kelas || '',
        sub_kelas: siswa.sub_kelas || '',
        angkatan: siswa.angkatan || '',
        jurusan: siswa.jurusan || '',
        status: siswa.status || 'Aktif',
        asal_sekolah: siswa.asal_sekolah || '',
        sekolah_id: siswa.sekolah_id || '',
        foto: null,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(`/siswa/${siswa.id}`, { forceFormData: true });
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Edit Siswa - ${siswa.nama}`} />

            <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <Link
                            href={`/siswa/${siswa.id}`}
                            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400 mb-2"
                        >
                            <i className="ph-duotone ph-arrow-left text-lg"></i>
                            Kembali ke Detail Siswa
                        </Link>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
                            Edit Data Siswa
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Perbarui informasi biodata, akademik, dan kontak untuk <strong>{siswa.nama}</strong>
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    <IdentitySection data={data} setData={setData} errors={errors} />
                    <AcademicSection data={data} setData={setData} errors={errors} sekolahs={sekolahs} />
                    <ParentContactSection data={data} setData={setData} errors={errors} currentFoto={siswa.foto} />

                    <div className="flex items-center justify-end gap-3 pt-1">
                        <Link
                            href={`/siswa/${siswa.id}`}
                            className="px-5 py-2.5 rounded-lg border border-surface-200 dark:border-surface-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                        >
                            Batal
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-6 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </button>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
