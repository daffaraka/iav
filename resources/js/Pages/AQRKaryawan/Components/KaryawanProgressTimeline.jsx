import React from 'react';
import { useForm } from '@inertiajs/react';

export default function KaryawanProgressTimeline({ tiket, canAddProgres }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        keterangan: '',
        filename: null,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(`/dashboard/aqr/tiket-karyawan/${tiket.id}/progres`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <div className="bg-white dark:bg-surface-900 rounded-xl shadow-sm border border-surface-200 dark:border-surface-800 p-6">
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-5">
                Progres Penanganan
            </h4>

            {canAddProgres && (
                <form onSubmit={handleSubmit} className="mb-6 space-y-3 pb-6 border-b border-surface-200 dark:border-surface-800">
                    <textarea
                        rows="3"
                        value={data.keterangan}
                        onChange={(e) => setData('keterangan', e.target.value)}
                        placeholder="Tulis catatan progres, tindak lanjut, atau informasi tambahan..."
                        className="w-full px-3.5 py-2.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-sm text-slate-900 dark:text-white focus:ring-brand-500"
                        required
                    />
                    {errors.keterangan && <p className="text-xs text-red-500">{errors.keterangan}</p>}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.pdf"
                            onChange={(e) => setData('filename', e.target.files[0] || null)}
                            className="text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-surface-100 dark:file:bg-surface-800 file:text-slate-700 dark:file:text-slate-300"
                        />
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                        >
                            {processing ? 'Menyimpan...' : 'Kirim Progres'}
                        </button>
                    </div>
                    {errors.filename && <p className="text-xs text-red-500">{errors.filename}</p>}
                </form>
            )}

            {tiket.progres && tiket.progres.length > 0 ? (
                <div className="space-y-3">
                    {tiket.progres.map((prog) => (
                        <div
                            key={prog.id}
                            className="p-4 rounded-lg border border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-800/50"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                    {prog.user?.name || 'Pengguna'}
                                </span>
                                <span className="text-xs text-slate-500">
                                    {new Date(prog.created_at).toLocaleString('id-ID')}
                                </span>
                            </div>
                            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                                {prog.keterangan}
                            </p>
                            {prog.filename && (
                                <a
                                    href={`/storage/${prog.filename}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 mt-2.5 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                                >
                                    <i className="ph ph-paperclip"></i>
                                    Lihat Lampiran Progres
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-slate-500 text-center py-4">
                    Belum ada progres yang dicatat.
                </p>
            )}
        </div>
    );
}
