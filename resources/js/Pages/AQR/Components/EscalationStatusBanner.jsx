import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import EscalationStatusBadge from '../Escalation/Components/EscalationStatusBadge';

export default function EscalationStatusBanner({
    escalation,
    reasonOptions = {},
    canReviewEscalation = false,
}) {
    const [activeAction, setActiveAction] = useState(null);
    const { data, setData, post, processing, errors, reset } = useForm({
        bps_response_note: '',
    });

    if (!escalation) return null;

    const reasonLabel = reasonOptions[escalation.reason_code] || escalation.reason_code;
    const isPending = escalation.status === 'pending_review';
    const isAccepted = escalation.status === 'accepted';
    const canAct = canReviewEscalation && (isPending || isAccepted);

    const openActionForm = (action) => {
        reset();
        setActiveAction(action);
    };

    const handleActionSubmit = (e) => {
        e.preventDefault();
        if (!activeAction) return;

        post(`/dashboard/aqr/eskalasi/${escalation.id}/${activeAction}`, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setActiveAction(null);
            },
        });
    };

    const actionMeta = {
        accept: {
            title: 'Terima Eskalasi BPS',
            placeholder: 'Catatan awal penanganan (opsional)...',
            buttonLabel: 'Konfirmasi Terima',
            buttonClass: 'bg-indigo-600 hover:bg-indigo-700',
            required: false,
        },
        return: {
            title: 'Kembalikan ke Unit Sekolah',
            placeholder: 'Tuliskan alasan pengembalian atau arahan tindak lanjut untuk unit...',
            buttonLabel: 'Kirim Pengembalian',
            buttonClass: 'bg-rose-600 hover:bg-rose-700',
            required: true,
        },
        resolve: {
            title: 'Tandai Penanganan BPS Selesai',
            placeholder: 'Ringkasan hasil penyelesaian / keputusan dari BPS...',
            buttonLabel: 'Selesaikan Eskalasi',
            buttonClass: 'bg-emerald-600 hover:bg-emerald-700',
            required: true,
        },
    };

    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-amber-200 dark:border-amber-500/30 shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-amber-50/70 dark:bg-amber-500/10 border-b border-amber-200/70 dark:border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                        <i className="ph-duotone ph-arrow-square-up-right text-xl"></i>
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                                Status Eskalasi BPS
                            </h3>
                            <EscalationStatusBadge status={escalation.status} />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Diajukan oleh <strong>{escalation.escalated_by?.name || '-'}</strong> pada{' '}
                            {format(new Date(escalation.created_at), 'd MMM yyyy, HH:mm', { locale: idLocale })}
                        </p>
                    </div>
                </div>

                {canAct && (
                    <div className="flex flex-wrap items-center gap-2">
                        {isPending && (
                            <button
                                type="button"
                                onClick={() => openActionForm('accept')}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                            >
                                Terima Eskalasi
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => openActionForm('resolve')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                        >
                            Selesaikan BPS
                        </button>
                        <button
                            type="button"
                            onClick={() => openActionForm('return')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 transition-colors"
                        >
                            Kembalikan ke Unit
                        </button>
                    </div>
                )}
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        Alasan Eskalasi
                    </p>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">{reasonLabel}</p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-line">
                        {escalation.reason_detail}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        Penanganan Tim BPS
                    </p>
                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {escalation.handled_by?.name || 'Belum diambil PIC BPS'}
                    </p>
                    {escalation.bps_response_note && (
                        <p className="text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-line">
                            {escalation.bps_response_note}
                        </p>
                    )}
                </div>
            </div>

            {activeAction && actionMeta[activeAction] && (
                <form
                    onSubmit={handleActionSubmit}
                    className="px-5 pb-5 pt-3 border-t border-surface-100 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/40 space-y-3"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            {actionMeta[activeAction].title}
                        </span>
                        <button
                            type="button"
                            onClick={() => setActiveAction(null)}
                            className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400"
                        >
                            Tutup
                        </button>
                    </div>
                    <textarea
                        rows={3}
                        value={data.bps_response_note}
                        onChange={(e) => setData('bps_response_note', e.target.value)}
                        placeholder={actionMeta[activeAction].placeholder}
                        required={actionMeta[activeAction].required}
                        className="w-full rounded-lg border border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-slate-800 dark:text-slate-100 text-sm px-3.5 py-2"
                    />
                    {errors.bps_response_note && (
                        <p className="text-xs text-rose-600">{errors.bps_response_note}</p>
                    )}
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveAction(null)}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-surface-200/60 dark:hover:bg-surface-700"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className={`px-4 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-50 ${actionMeta[activeAction].buttonClass}`}
                        >
                            {processing ? 'Menyimpan...' : actionMeta[activeAction].buttonLabel}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
