import React from 'react';
import SimulatorSlidersGroup from './SimulatorSlidersGroup';

export default function SimulatorFormFields({
    data,
    errors = {},
    measuredOptions = [],
    isBusy = false,
    onChangeField,
    onSubmit,
}) {
    return (
        <form
            onSubmit={onSubmit}
            className="lg:col-span-7 bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 p-4 sm:p-6 shadow-soft space-y-4"
        >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Jenjang Sekolah
                    </label>
                    <select
                        value={data.jenjang}
                        onChange={(e) => onChangeField('jenjang', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-surface-200 dark:border-slate-600 bg-surface-50 dark:bg-surface-900 text-sm text-slate-800 dark:text-white"
                    >
                        <option value="SD">SD</option>
                        <option value="SMP">SMP</option>
                        <option value="SMA">SMA</option>
                    </select>
                    {errors.jenjang && <p className="text-xs text-rose-500 mt-1">{errors.jenjang}</p>}
                </div>

                <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Kategori AqrOption (Kosongkan untuk Auto-Detect TF-IDF)
                    </label>
                    <select
                        value={data.option_id}
                        onChange={(e) => onChangeField('option_id', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-surface-200 dark:border-slate-600 bg-surface-50 dark:bg-surface-900 text-sm text-slate-800 dark:text-white"
                    >
                        <option value="">-- Deteksi Otomatis dari Teks Masalah --</option>
                        {measuredOptions.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                                {opt.nama_option} ({opt.kategori_pic})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Judul Masalah Sekolah
                </label>
                <input
                    type="text"
                    value={data.judul_kendala}
                    onChange={(e) => onChangeField('judul_kendala', e.target.value)}
                    placeholder="Contoh: Jaringan internet ruang kelas 12 putus saat simulasi ujian"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-surface-200 dark:border-slate-600 bg-surface-50 dark:bg-surface-900 text-sm text-slate-800 dark:text-white"
                    required
                />
                {errors.judul_kendala && <p className="text-xs text-rose-500 mt-1">{errors.judul_kendala}</p>}
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Kronologi / Detail Masalah (Dianalisis dengan TF-IDF Cosine Polarity)
                </label>
                <textarea
                    rows="3"
                    value={data.detail_kendala}
                    onChange={(e) => onChangeField('detail_kendala', e.target.value)}
                    placeholder="Tuliskan kronologi atau dampak masalah terhadap siswa / KBM..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-surface-200 dark:border-slate-600 bg-surface-50 dark:bg-surface-900 text-sm text-slate-800 dark:text-white"
                    required
                />
                {errors.detail_kendala && <p className="text-xs text-rose-500 mt-1">{errors.detail_kendala}</p>}
            </div>

            <SimulatorSlidersGroup data={data} onChangeField={onChangeField} />

            <div className="pt-2 flex items-center justify-end">
                <button
                    type="submit"
                    disabled={isBusy}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
                >
                    {isBusy ? 'Menghitung Skor ML...' : 'Hitung Skor Urgensi [-1 s/d +1]'}
                </button>
            </div>
        </form>
    );
}
