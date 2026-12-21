import React, { useState } from 'react';

export default function InconsistencyReportPanel({
    summary,
    token,
    onSelectStatusFilter,
}) {
    const [anomalyFormat, setAnomalyFormat] = useState('xlsx');

    if (!summary) return null;

    const { breakdown, missing_headers: missingHeaders = [] } = summary;
    const totalAnomalies =
        (summary.counts?.fixed ?? 0) +
        (summary.counts?.warning ?? 0) +
        (summary.counts?.error ?? 0);

    const checkItems = [
        {
            title: '1. Jenis Kelamin (L/Lelaki, P/Perempuan)',
            fixed: breakdown.jenis_kelamin_fixed,
            errors: breakdown.jenis_kelamin_error,
            hint: 'Seragamkan L, Lk, Lelaki, P, Pr, Wanita ke format standar.',
        },
        {
            title: '2. Format Tanggal Lahir',
            fixed: breakdown.tanggal_lahir_fixed,
            errors: breakdown.tanggal_lahir_error,
            hint: 'Konversi DD/MM/YYYY, serial Excel, & nama bulan teks ke YYYY-MM-DD.',
        },
        {
            title: '3. Nomor Telepon',
            fixed: breakdown.no_telepon_fixed,
            errors: breakdown.no_telepon_error,
            hint: 'Pulihkan angka 0 hilang, ubah +62/62, & deteksi notasi ilmiah Excel.',
        },
        {
            title: '4. Kelas & Duplikat Mass Assignment',
            fixed: breakdown.kelas_fixed ?? 0,
            fixedLabel: 'Kelas Dirapikan',
            errors: breakdown.duplicate_nis + breakdown.duplicate_nisn,
            extraNote: [
                breakdown.empty_kelas > 0 ? `${breakdown.empty_kelas} Kelas kosong` : null,
                breakdown.duplicate_email > 0 ? `${breakdown.duplicate_email} berbagi Email` : null,
            ]
                .filter(Boolean)
                .join(' • ') || null,
            hint: 'Seragamkan Kelas B -> B, 10 A -> 10A, dan cegah duplikat NIS/NISN lintas tab.',
        },
    ];

    return (
        <div className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-softer p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Ringkasan Pengecekan Ketidakkonsistenan Data
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Hasil deteksi otomatis anomali kolom dan perbaikan format sebelum generate SQL
                    </p>
                </div>

                {totalAnomalies > 0 && token && (
                    <div className="flex items-center gap-2 shrink-0">
                        <select
                            value={anomalyFormat}
                            onChange={(e) => setAnomalyFormat(e.target.value)}
                            aria-label="Format laporan anomali"
                            className="rounded-lg border-amber-300 dark:border-amber-700 bg-white dark:bg-surface-900 text-xs font-semibold text-slate-700 dark:text-slate-200 py-1.5"
                        >
                            <option value="xlsx">Excel (.xlsx)</option>
                            <option value="csv">CSV (.csv)</option>
                        </select>
                        <a
                            href={`/siswa/sql-generator/download-anomalies/${token}?format=${anomalyFormat}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/25 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
                        >
                            <i className="ph-duotone ph-warning-circle text-sm"></i>
                            Unduh Anomali (.{anomalyFormat})
                        </a>
                    </div>
                )}
            </div>

            {missingHeaders.length > 0 && (
                <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                    <span className="font-bold">Header wajib tidak terdeteksi:</span>{' '}
                    {missingHeaders.join(', ')}. Pastikan baris pertama file menggunakan judul kolom yang sesuai.
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {checkItems.map((item) => (
                    <div
                        key={item.title}
                        className="rounded-lg border border-slate-200/90 dark:border-slate-700/70 bg-slate-50/70 dark:bg-surface-900/40 p-3.5 flex flex-col justify-between gap-2.5"
                    >
                        <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                {item.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                                {item.hint}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <button
                                type="button"
                                onClick={() => onSelectStatusFilter('fixed')}
                                className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 border border-brand-200/70 dark:border-brand-700/50"
                            >
                                {item.fixed} {item.fixedLabel || 'Diperbaiki'}
                            </button>
                            <button
                                type="button"
                                onClick={() => onSelectStatusFilter('error')}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                    item.errors > 0
                                        ? 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                        : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/50'
                                }`}
                            >
                                {item.errors} Error
                            </button>
                            {item.extraNote && (
                                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                                    {item.extraNote}
                                </span>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
