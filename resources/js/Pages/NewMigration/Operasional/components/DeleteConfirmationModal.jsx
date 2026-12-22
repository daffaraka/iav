import React, { useEffect, useState } from 'react';
import { formatNumberId } from './operasionalUtils';

export default function DeleteConfirmationModal({
    modalState,
    tableMeta,
    referencedBy = [],
    processing = false,
    onCancel,
    onConfirm,
}) {
    const [confirmed, setConfirmed] = useState(false);
    const [forceFkBypass, setForceFkBypass] = useState(true);

    useEffect(() => {
        setConfirmed(false);
        setForceFkBypass(true);
    }, [modalState]);

    if (!modalState) return null;

    const isTruncate = modalState.type === 'truncate';
    const isBulk = modalState.type === 'bulk';
    const tableName = tableMeta?.name || '';
    const canSubmit = !processing && (!isTruncate || confirmed);

    const title = isTruncate
        ? `Hapus Semua Data — ${tableMeta?.label || tableName}`
        : isBulk
            ? `Hapus ${modalState.rowKeys?.length || 0} Baris Terpilih`
            : `Hapus 1 Baris (${tableName})`;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-sm">
            <div className="w-full max-w-md bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 bg-rose-50/70 dark:bg-rose-950/30">
                    <h3 className="text-base font-bold text-rose-700 dark:text-rose-300">
                        {title}
                    </h3>
                    <p className="text-xs text-rose-600/90 dark:text-rose-400 mt-0.5">
                        Penghapusan langsung ke database dan tercatat di log sistem.
                    </p>
                </div>

                <div className="p-5 space-y-4 text-xs text-slate-700 dark:text-slate-300">
                    {isTruncate ? (
                        <div className="space-y-3">
                            <p>
                                Seluruh{' '}
                                <span className="font-bold text-slate-900 dark:text-white">
                                    {formatNumberId(tableMeta?.rows_count)} baris
                                </span>{' '}
                                di tabel <span className="font-mono font-bold">{tableName}</span> akan dikosongkan permanen.
                            </p>

                            {referencedBy.length > 0 && (
                                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
                                    <span className="font-semibold">Tabel terkait:</span>{' '}
                                    <span className="font-mono">
                                        {referencedBy.map((r) => r.table_name).join(', ')}
                                    </span>
                                </div>
                            )}

                            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={confirmed}
                                    onChange={(e) => setConfirmed(e.target.checked)}
                                    className="mt-0.5 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                                />
                                <span className="font-semibold text-rose-800 dark:text-rose-200">
                                    Saya yakin ingin mengosongkan semua data di tabel {tableName}.
                                </span>
                            </label>
                        </div>
                    ) : (
                        <p>
                            {isBulk
                                ? `Anda akan menghapus ${modalState.rowKeys?.length || 0} baris terpilih dari tabel `
                                : 'Anda akan menghapus baris dengan kunci '}
                            {!isBulk && (
                                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                    {JSON.stringify(modalState.rowKey)}
                                </span>
                            )}
                            {isBulk ? <span className="font-mono font-bold">{tableName}</span> : ` dari tabel ${tableName}`}.
                        </p>
                    )}

                    <label className="flex items-start gap-2 p-3 rounded-lg bg-slate-50 dark:bg-surface-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={forceFkBypass}
                            onChange={(e) => setForceFkBypass(e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                        />
                        <span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                                Bypass Foreign Key Check
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                Izinkan hapus langsung meskipun tabel lain berelasi ke data ini.
                            </span>
                        </span>
                    </label>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2 bg-slate-50 dark:bg-surface-900/50">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={processing}
                        className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        disabled={!canSubmit}
                        onClick={() => onConfirm({ ...modalState, forceFkBypass, confirmed })}
                        className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                        {processing
                            ? 'Menghapus...'
                            : isTruncate
                                ? 'Hapus Semua Data'
                                : 'Hapus Permanen'}
                    </button>
                </div>
            </div>
        </div>
    );
}
