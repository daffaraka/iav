import React from 'react';

const INPUT_CLASS =
    'w-full px-3.5 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-slate-800 dark:text-slate-100 text-sm focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500';

function FormField({ label, required = false, error, children, className = '' }) {
    return (
        <div className={`space-y-1 ${className}`}>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            {children}
            {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
    );
}

export function IdentitySection({ data, setData, errors }) {
    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white pb-2 border-b border-surface-200 dark:border-surface-700">
                Identitas Pribadi
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FormField label="Nama Lengkap" required error={errors.nama} className="sm:col-span-2 lg:col-span-3">
                    <input
                        type="text"
                        value={data.nama}
                        onChange={(e) => setData('nama', e.target.value)}
                        className={INPUT_CLASS}
                        required
                    />
                </FormField>
                <FormField label="NIS" error={errors.nis}>
                    <input
                        type="text"
                        value={data.nis}
                        onChange={(e) => setData('nis', e.target.value)}
                        className={INPUT_CLASS}
                    />
                </FormField>
                <FormField label="NISN" error={errors.nisn}>
                    <input
                        type="text"
                        value={data.nisn}
                        onChange={(e) => setData('nisn', e.target.value)}
                        className={INPUT_CLASS}
                    />
                </FormField>
                <FormField label="Jenis Kelamin" required error={errors.jenis_kelamin}>
                    <select
                        value={data.jenis_kelamin}
                        onChange={(e) => setData('jenis_kelamin', e.target.value)}
                        className={INPUT_CLASS}
                        required
                    >
                        <option value="Laki-laki">Laki-laki</option>
                        <option value="Perempuan">Perempuan</option>
                    </select>
                </FormField>
                <FormField label="Tempat Lahir" required error={errors.tempat_lahir}>
                    <input
                        type="text"
                        value={data.tempat_lahir}
                        onChange={(e) => setData('tempat_lahir', e.target.value)}
                        className={INPUT_CLASS}
                        required
                    />
                </FormField>
                <FormField label="Tanggal Lahir" error={errors.tanggal_lahir}>
                    <input
                        type="date"
                        value={data.tanggal_lahir}
                        onChange={(e) => setData('tanggal_lahir', e.target.value)}
                        className={INPUT_CLASS}
                    />
                </FormField>
                <FormField label="Agama" required error={errors.agama}>
                    <input
                        type="text"
                        value={data.agama}
                        onChange={(e) => setData('agama', e.target.value)}
                        className={INPUT_CLASS}
                        required
                    />
                </FormField>
                <FormField label="Alamat" required error={errors.alamat} className="sm:col-span-2 lg:col-span-3">
                    <textarea
                        rows="2"
                        value={data.alamat}
                        onChange={(e) => setData('alamat', e.target.value)}
                        className={INPUT_CLASS}
                        required
                    />
                </FormField>
            </div>
        </div>
    );
}

export function AcademicSection({ data, setData, errors, sekolahs = [] }) {
    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white pb-2 border-b border-surface-200 dark:border-surface-700">
                Data Akademik &amp; Sekolah
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <FormField label="Unit Sekolah" required error={errors.sekolah_id} className="sm:col-span-2">
                    <select
                        value={data.sekolah_id}
                        onChange={(e) => setData('sekolah_id', e.target.value)}
                        className={INPUT_CLASS}
                        required
                    >
                        <option value="">Pilih Sekolah</option>
                        {sekolahs.map((s) => (
                            <option key={s.id} value={s.id}>{s.nama_sekolah}</option>
                        ))}
                    </select>
                </FormField>
                <FormField label="Jenjang" required error={errors.jenjang}>
                    <select
                        value={data.jenjang}
                        onChange={(e) => setData('jenjang', e.target.value)}
                        className={INPUT_CLASS}
                        required
                    >
                        {['KB', 'TK', 'SD', 'SMP', 'SMA'].map((j) => (
                            <option key={j} value={j}>{j}</option>
                        ))}
                    </select>
                </FormField>
                <FormField label="Status" error={errors.status}>
                    <select
                        value={data.status}
                        onChange={(e) => setData('status', e.target.value)}
                        className={INPUT_CLASS}
                    >
                        <option value="Aktif">Aktif</option>
                        <option value="Lulus">Lulus</option>
                        <option value="Pindah">Pindah</option>
                        <option value="Nonaktif">Nonaktif</option>
                    </select>
                </FormField>
                <FormField label="Kelas" error={errors.kelas}>
                    <input type="text" value={data.kelas} onChange={(e) => setData('kelas', e.target.value)} className={INPUT_CLASS} />
                </FormField>
                <FormField label="Sub Kelas" error={errors.sub_kelas}>
                    <input type="text" value={data.sub_kelas} onChange={(e) => setData('sub_kelas', e.target.value)} className={INPUT_CLASS} />
                </FormField>
                <FormField label="Tahun Ajaran" error={errors.tahun_ajaran}>
                    <input type="text" value={data.tahun_ajaran} onChange={(e) => setData('tahun_ajaran', e.target.value)} placeholder="2025/2026" className={INPUT_CLASS} />
                </FormField>
                <FormField label="Angkatan" error={errors.angkatan}>
                    <input type="text" value={data.angkatan} onChange={(e) => setData('angkatan', e.target.value)} className={INPUT_CLASS} />
                </FormField>
                <FormField label="Jurusan" error={errors.jurusan} className="sm:col-span-2">
                    <input type="text" value={data.jurusan} onChange={(e) => setData('jurusan', e.target.value)} className={INPUT_CLASS} />
                </FormField>
                <FormField label="Asal Sekolah" error={errors.asal_sekolah} className="sm:col-span-2">
                    <input type="text" value={data.asal_sekolah} onChange={(e) => setData('asal_sekolah', e.target.value)} className={INPUT_CLASS} />
                </FormField>
            </div>
        </div>
    );
}

export function ParentContactSection({ data, setData, errors, currentFoto }) {
    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white pb-2 border-b border-surface-200 dark:border-surface-700">
                Orang Tua, Kontak &amp; Foto
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FormField label="Nama Orang Tua / Wali" required error={errors.nama_orang_tua}>
                    <input type="text" value={data.nama_orang_tua} onChange={(e) => setData('nama_orang_tua', e.target.value)} className={INPUT_CLASS} required />
                </FormField>
                <FormField label="Nama Ayah" error={errors.nama_ayah}>
                    <input type="text" value={data.nama_ayah} onChange={(e) => setData('nama_ayah', e.target.value)} className={INPUT_CLASS} />
                </FormField>
                <FormField label="Nama Ibu" error={errors.nama_ibu}>
                    <input type="text" value={data.nama_ibu} onChange={(e) => setData('nama_ibu', e.target.value)} className={INPUT_CLASS} />
                </FormField>
                <FormField label="No. HP / WhatsApp" required error={errors.no_hp}>
                    <input type="text" value={data.no_hp} onChange={(e) => setData('no_hp', e.target.value)} className={INPUT_CLASS} required />
                </FormField>
                <FormField label="Email" error={errors.email}>
                    <input type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} className={INPUT_CLASS} />
                </FormField>
                <FormField label="Foto Siswa (Opsional, maks. 2MB)" error={errors.foto}>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setData('foto', e.target.files[0] || null)}
                        className="block w-full text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 dark:file:bg-brand-500/15 dark:file:text-brand-300"
                    />
                    {currentFoto && <span className="text-[11px] text-slate-500">Foto tersimpan saat ini ada.</span>}
                </FormField>
            </div>
        </div>
    );
}
