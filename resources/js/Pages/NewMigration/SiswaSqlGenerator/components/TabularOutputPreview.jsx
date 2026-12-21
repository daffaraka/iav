import React from 'react';

export default function TabularOutputPreview({ tabularPreview, format }) {
    const columns = tabularPreview?.columns || [];
    const rows = tabularPreview?.preview_rows || [];
    const totalRows = tabularPreview?.total_rows || 0;

    return (
        <div className="bg-white dark:bg-surface-900/80 border-t border-slate-100 dark:border-slate-700/70">
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-surface-900 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span>
                    Preview {format.toUpperCase()} — menampilkan {rows.length} dari {totalRows} baris bersih
                </span>
                {format === 'xlsx' && (
                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Multi-sheet otomatis per tab &amp; sel teks terjaga (nol di depan NISN/HP tidak hilang)
                    </span>
                )}
            </div>

            <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-100 dark:bg-surface-800 border-b border-slate-200 dark:border-slate-700">
                        <tr>
                            {columns.map((col) => (
                                <th
                                    key={col}
                                    className="py-2 px-3 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                                >
                                    {col}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                        {rows.length === 0 ? (
                            <tr>
                                <td colSpan={Math.max(1, columns.length)} className="py-8 text-center text-slate-500">
                                    Tidak ada baris yang memenuhi kriteria keluaran saat ini.
                                </td>
                            </tr>
                        ) : (
                            rows.map((cells, rIdx) => (
                                <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-surface-800/60">
                                    {cells.map((val, cIdx) => (
                                        <td
                                            key={cIdx}
                                            className="py-2 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap max-w-[260px] truncate"
                                            title={val}
                                        >
                                            {val !== '' ? val : <span className="text-slate-400 italic">kosong</span>}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
