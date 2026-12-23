import React from 'react';
import { useForm } from '@inertiajs/react';

export default function EscalationRequestModal({
    isOpen,
    onClose,
    tiketId,
    reasonOptions = {},
}) {
    const optionEntries = Object.entries(reasonOptions);
    const defaultReason = optionEntries[0]?.[0] || 'authority';

    const { data, setData, post, processing, errors, reset } = useForm({
        reason_code: defaultReason,
        reason_detail: '',
    });

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        post(`/dashboard/aqr/tiket/${tiketId}/eskalasi`, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
                onClick={onClose}
            ></div>

            <div className="relative z-10 w-full max-w-lg bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-surface-100 dark:border-surface-700 flex items-center justify-between bg-amber-50/70 dark:bg-amber-500/10">
                    <div>
                        <h3 className="text-base font-bold text-slate-800 dark:text-white">
                            Eskalasi Masalah ke BPS
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Tiket akan diteruskan ke tim BPS untuk tinjauan dan penanganan pusat.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                        <i className="ph-duotone ph-x text-lg"></i>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Alasan Utama Eskalasi
                        </label>
                        <select
                            value={data.reason_code}
                            onChange={(e) => setData('reason_code', e.target.value)}
                            className="w-full rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-slate-100 text-sm px-3.5 py-2.5 focus:ring-brand-500 focus:border-brand-500"
                            required
                        >
                            {optionEntries.map(([code, label]) => (
                                <option key={code} value={code}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        {errors.reason_code && (
                            <p className="text-xs text-rose-600 mt-1">{errors.reason_code}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Penjelasan &amp; Upaya yang Sudah Dilakukan di Unit
                        </label>
                        <textarea
                            rows={4}
                            value={data.reason_detail}
                            onChange={(e) => setData('reason_detail', e.target.value)}
                            placeholder="Jelaskan kendala, langkah penanganan awal di unit, dan dukungan yang dibutuhkan dari BPS..."
                            className="w-full rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-slate-100 text-sm px-3.5 py-2.5 focus:ring-brand-500 focus:border-brand-500"
                            required
                            minLength={10}
                        />
                        {errors.reason_detail && (
                            <p className="text-xs text-rose-600 mt-1">{errors.reason_detail}</p>
                        )}
                        {errors.escalation && (
                            <p className="text-xs text-rose-600 mt-1">{errors.escalation}</p>
                        )}
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-lg text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-sm disabled:opacity-50 transition-colors"
                        >
                            {processing ? 'Mengirim...' : 'Kirim Eskalasi ke BPS'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
