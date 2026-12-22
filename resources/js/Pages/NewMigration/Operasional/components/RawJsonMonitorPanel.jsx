import React, { useMemo, useState } from 'react';

export default function RawJsonMonitorPanel({ activeTable }) {
    const [copied, setCopied] = useState(false);

    const rawPayload = useMemo(() => {
        if (!activeTable) return '{}';
        return JSON.stringify(
            {
                table: activeTable.meta?.name,
                fetched_at: activeTable.meta?.fetched_at,
                pagination: activeTable.pagination,
                rows: (activeTable.rows || []).map((r) => r.data),
            },
            null,
            2
        );
    }, [activeTable]);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(rawPayload);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Raw JSON Stream — {activeTable?.meta?.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Inspeksi payload mentah database (kolom sensitif otomatis disamarkan).
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleCopy}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-brand-600 text-white hover:opacity-90 transition-opacity self-start sm:self-auto"
                >
                    {copied ? 'JSON Tersalin' : 'Salin Raw JSON'}
                </button>
            </div>

            <pre className="p-4 rounded-xl bg-surface-900 text-emerald-300 text-xs font-mono overflow-x-auto max-h-[520px] leading-relaxed border border-slate-800">
                {rawPayload}
            </pre>
        </div>
    );
}
