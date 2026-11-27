import React from 'react';
import { useForm } from '@inertiajs/react';

export default function SatisfactionModal({ isOpen, onClose, noTiket }) {
    const { data, setData, post, processing, errors } = useForm({
        rating: 0,
        deskripsi_penilaian: '',
    });

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        post(`/helpdesk/kepuasan/store/${encodeURIComponent(noTiket)}`, {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        Penilaian Kepuasan Layanan
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                        <i className="ph ph-x text-xl"></i>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                            Bagaimana penilaian Anda terhadap kecepatan dan solusi penanganan tiket <span className="font-mono font-semibold">#{noTiket}</span>?
                        </p>
                        <div className="flex items-center justify-center gap-2 py-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setData('rating', star)}
                                    className="text-3xl transition-transform hover:scale-110 focus:outline-none"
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
                        {errors.rating && <p className="text-xs text-red-500 text-center">{errors.rating}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Ulasan Tambahan (Opsional)
                        </label>
                        <textarea
                            rows="3"
                            value={data.deskripsi_penilaian}
                            onChange={(e) => setData('deskripsi_penilaian', e.target.value)}
                            placeholder="Tulis komentar atau saran Anda..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing || data.rating < 1}
                            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-50"
                        >
                            {processing ? 'Menyimpan...' : 'Kirim Penilaian'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
