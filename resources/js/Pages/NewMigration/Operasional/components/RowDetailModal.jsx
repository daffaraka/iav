import React, { useState } from 'react';

export default function RowDetailModal({ row, tableName, onClose }) {
    const [copied, setCopied] = useState(false);

    if (!row) return null;

    const jsonText = JSON.stringify(row.data, null, 2);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(jsonText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="w-full max-w-3xl bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Detail Raw Baris — <span className="font-mono">{tableName}</span>
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            Key: {JSON.stringify(row.row_key)}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCopy}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700"
                        >
                            {copied ? 'Tersalin' : 'Salin JSON'}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                            Tutup
                        </button>
                    </div>
                </div>

                <div className="p-5 overflow-y-auto space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.entries(row.data || {}).map(([key, value]) => (
                            <div
                                key={key}
                                className="p-3 rounded-lg bg-slate-50 dark:bg-surface-900 border border-slate-200/70 dark:border-slate-700/70"
                            >
                                <p className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 mb-1">
                                    {key}
                                </p>
                                <p className="text-xs font-mono text-slate-900 dark:text-slate-100 break-all whitespace-pre-wrap">
                                    {value === null || value === undefined ? (
                                        <span className="italic text-slate-400">NULL</span>
                                    ) : typeof value === 'object' ? (
                                        JSON.stringify(value, null, 2)
                                    ) : (
                                        String(value)
                                    )}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                            Payload JSON Mentah
                        </p>
                        <pre className="p-3.5 rounded-lg bg-surface-900 text-emerald-300 text-xs font-mono overflow-x-auto">
                            {jsonText}
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
}
