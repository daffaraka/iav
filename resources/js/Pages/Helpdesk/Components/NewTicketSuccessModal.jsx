import React, { useState } from 'react';

export default function NewTicketSuccessModal({ isOpen, onClose, noTiket, email }) {
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(noTiket);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Abaikan jika clipboard API diblokir
        }
    };

    return (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-md p-6 text-center">
                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-3xl">
                    <i className="ph-fill ph-check-circle"></i>
                </div>

                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    Tiket Berhasil Dibuat
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
                    Simpan nomor tiket berikut untuk melacak status penanganan laporan Anda.
                </p>

                <div className="mt-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                    <span className="font-mono text-lg font-extrabold text-blue-600 dark:text-cyan-400">
                        {noTiket}
                    </span>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90"
                    >
                        {copied ? 'Tersalin' : 'Salin'}
                    </button>
                </div>

                {email && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                        Konfirmasi juga dikirimkan ke <span className="font-semibold">{email}</span>.
                    </p>
                )}

                <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors"
                >
                    Lihat Detail Tiket
                </button>
            </div>
        </div>
    );
}
