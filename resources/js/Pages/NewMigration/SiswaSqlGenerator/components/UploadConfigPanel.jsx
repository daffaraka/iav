import React, { useRef, useState } from 'react';

export default function UploadConfigPanel({
    data,
    setData,
    errors,
    processing,
    onSubmit,
    hasResult,
}) {
    const fileInputRef = useRef(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleFileSelect = (file) => {
        if (!file) return;
        setData('file', file);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const dropped = e.dataTransfer?.files?.[0];
        if (dropped) handleFileSelect(dropped);
    };

    const handlePresetChange = (preset) => {
        setData((prev) => ({
            ...prev,
            schema_preset: preset,
            table_name: preset === 'master_siswas' ? 'master_siswas' : 'siswa',
        }));
    };

    return (
        <form
            onSubmit={onSubmit}
            className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-soft p-4 sm:p-6 space-y-5"
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/70">
                <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        Upload File CSV / XLSX &amp; Aturan Normalisasi
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Mendukung workbook multi-tab All Jenjang (.xlsx 9 tab, 15 kolom A–O &amp; 12 kolom KB Pamulang) maupun file satuan .csv
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                        href="/siswa/sql-generator/template?format=csv"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-brand-200 dark:border-brand-700/60 bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/40 transition-colors"
                    >
                        <i className="ph-duotone ph-file-csv text-base"></i>
                        Template (.csv)
                    </a>
                    <a
                        href="/siswa/sql-generator/template?format=xlsx"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                    >
                        <i className="ph-duotone ph-file-xls text-base"></i>
                        Template (.xlsx)
                    </a>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Dropzone */}
                <div className="lg:col-span-5 flex flex-col">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        File Sumber (.csv atau .xlsx, maks. 20 MB)
                    </label>
                    <div
                        onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`flex-1 min-h-[152px] rounded-xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                            isDragging
                                ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30'
                                : 'border-slate-300 dark:border-slate-600 bg-slate-50/70 dark:bg-surface-900/50 hover:border-brand-400'
                        }`}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv,.xlsx,.txt"
                            className="hidden"
                            onChange={(e) => handleFileSelect(e.target.files?.[0])}
                        />
                        <i className="ph-duotone ph-cloud-arrow-up text-3xl text-brand-600 dark:text-brand-400 mb-2"></i>
                        {data.file ? (
                            <div className="space-y-1 max-w-full px-2">
                                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                    {data.file.name}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {(data.file.size / 1024).toFixed(1)} KB — Klik untuk ganti file
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-1">
                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                    Seret file ke sini atau klik untuk memilih
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Mendukung delimiter koma (,), titik koma (;), tab, dan workbook Excel (.xlsx)
                                </p>
                            </div>
                        )}
                    </div>
                    {errors.file && (
                        <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                            {errors.file}
                        </p>
                    )}
                </div>

                {/* Normalization & SQL Options */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 content-start">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Standar Jenis Kelamin
                        </label>
                        <select
                            value={data.gender_format}
                            onChange={(e) => setData('gender_format', e.target.value)}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-sm text-slate-800 dark:text-slate-100 focus:border-brand-500 focus:ring-brand-500"
                        >
                            <option value="full">Laki-laki / Perempuan</option>
                            <option value="short">L / P</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Standar Nomor Telepon
                        </label>
                        <select
                            value={data.phone_format}
                            onChange={(e) => setData('phone_format', e.target.value)}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-sm text-slate-800 dark:text-slate-100 focus:border-brand-500 focus:ring-brand-500"
                        >
                            <option value="local">Lokal Indonesia (08xxx)</option>
                            <option value="international">Internasional (628xxx)</option>
                            <option value="e164">E.164 (+628xxx)</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Prioritas Format Tanggal
                        </label>
                        <select
                            value={data.date_order}
                            onChange={(e) => setData('date_order', e.target.value)}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-sm text-slate-800 dark:text-slate-100 focus:border-brand-500 focus:ring-brand-500"
                        >
                            <option value="auto">Otomatis per Tab (DMY / MDY)</option>
                            <option value="DMY">DD/MM/YYYY (Indonesia)</option>
                            <option value="MDY">MM/DD/YYYY (US/Excel EN)</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Target Skema SQL
                        </label>
                        <select
                            value={data.schema_preset}
                            onChange={(e) => handlePresetChange(e.target.value)}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-sm text-slate-800 dark:text-slate-100 focus:border-brand-500 focus:ring-brand-500"
                        >
                            <option value="master_siswas">Tabel master_siswas (IAV)</option>
                            <option value="csv_columns">Kolom 1:1 Format CSV</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Nama Tabel SQL
                        </label>
                        <input
                            type="text"
                            value={data.table_name}
                            onChange={(e) => setData('table_name', e.target.value)}
                            placeholder="master_siswas"
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-sm text-slate-800 dark:text-slate-100 focus:border-brand-500 focus:ring-brand-500"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                            Mode Query Massal
                        </label>
                        <select
                            value={data.sql_mode}
                            onChange={(e) => setData('sql_mode', e.target.value)}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-sm text-slate-800 dark:text-slate-100 focus:border-brand-500 focus:ring-brand-500"
                        >
                            <option value="insert">INSERT INTO (Batch)</option>
                            <option value="insert_ignore">INSERT IGNORE INTO</option>
                            <option value="upsert">UPSERT (ON DUPLICATE KEY)</option>
                        </select>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3 pt-1 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Proses hanya membaca file &amp; membuat SQL tanpa menyentuh database.
                        </p>
                        <button
                            type="submit"
                            disabled={processing || !data.file}
                            className="px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {processing
                                ? 'Memproses & Memvalidasi...'
                                : hasResult
                                    ? 'Proses Ulang & Generate SQL'
                                    : 'Validasi Data & Generate SQL'}
                        </button>
                    </div>
                </div>
            </div>
        </form>
    );
}
