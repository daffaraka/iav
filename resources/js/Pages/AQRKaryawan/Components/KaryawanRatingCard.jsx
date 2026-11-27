import React from 'react';
import { useForm } from '@inertiajs/react';

export default function KaryawanRatingCard({ tiket, canRate }) {
    const { data, setData, post, processing, errors } = useForm({
        rating: tiket.rating || 0,
        deskripsi_penilaian: tiket.deskripsi_penilaian || '',
    });

    if (tiket.status !== 'Selesai') {
        return null;
    }

    const handleSubmit = (e) => {
        e.preventDefault();
        post(`/dashboard/aqr/tiket-karyawan/${tiket.id}/rating`, {
            preserveScroll: true,
        });
    };

    return (
        <div className="bg-white dark:bg-surface-900 rounded-xl shadow-sm border border-surface-200 dark:border-surface-800 p-6">
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-3">
                Penilaian Kepuasan Layanan
            </h4>

            {tiket.rating ? (
                <div className="space-y-2">
                    <div className="flex items-center gap-1 text-amber-400 text-xl">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <i
                                key={star}
                                className={star <= tiket.rating ? 'ph-fill ph-star' : 'ph ph-star text-slate-300 dark:text-slate-600'}
                            ></i>
                        ))}
                        <span className="ml-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {tiket.rating}/5 ({tiket.kepuasan || 'Tersimpan'})
                        </span>
                    </div>
                    {tiket.deskripsi_penilaian && (
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            "{tiket.deskripsi_penilaian}"
                        </p>
                    )}
                </div>
            ) : canRate ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setData('rating', star)}
                                className="text-2xl transition-transform hover:scale-110 focus:outline-none"
                                title={`Beri ${star} bintang`}
                            >
                                <i
                                    className={
                                        star <= data.rating
                                            ? 'ph-fill ph-star text-amber-400'
                                            : 'ph ph-star text-slate-300 dark:text-slate-600'
                                    }
                                ></i>
                            </button>
                        ))}
                    </div>
                    {errors.rating && <p className="text-xs text-red-500">{errors.rating}</p>}

                    <textarea
                        rows="3"
                        value={data.deskripsi_penilaian}
                        onChange={(e) => setData('deskripsi_penilaian', e.target.value)}
                        placeholder="Bagikan ulasan singkat mengenai penanganan tiket ini (opsional)..."
                        className="w-full px-3.5 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-sm text-slate-900 dark:text-white"
                    />

                    <button
                        type="submit"
                        disabled={processing || data.rating < 1}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                    >
                        {processing ? 'Menyimpan...' : 'Kirim Penilaian'}
                    </button>
                </form>
            ) : (
                <p className="text-sm text-slate-500">Pelapor belum memberikan penilaian.</p>
            )}
        </div>
    );
}
