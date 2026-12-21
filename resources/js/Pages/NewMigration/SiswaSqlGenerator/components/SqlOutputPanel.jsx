import React, { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import TabularOutputPreview from './TabularOutputPreview';

const FORMAT_OPTIONS = [
    { key: 'sql', label: 'SQL (.sql)' },
    { key: 'xlsx', label: 'Excel (.xlsx)' },
    { key: 'csv', label: 'CSV (.csv)' },
];

export default function SqlOutputPanel({ result }) {
    const [copied, setCopied] = useState(false);
    const [rebuilding, setRebuilding] = useState(false);
    const [exportFormat, setExportFormat] = useState(result?.options?.export_format || 'sql');
    const [sqlOpts, setSqlOpts] = useState({
        export_format: result?.options?.export_format || 'sql',
        schema_preset: result?.options?.schema_preset || 'master_siswas',
        table_name: result?.options?.table_name || 'master_siswas',
        sql_mode: result?.options?.sql_mode || 'insert',
        chunk_size: result?.options?.chunk_size || 250,
        filter_sheet: result?.options?.filter_sheet || 'all',
        include_warnings: result?.options?.include_warnings ?? true,
        include_errors: result?.options?.include_errors ?? false,
        include_timestamps: result?.options?.include_timestamps ?? true,
        tahun_ajaran: result?.options?.tahun_ajaran || '2025/2026',
        status_siswa: result?.options?.status_siswa || 'Aktif',
    });

    useEffect(() => {
        if (!result?.options) return;
        const fmt = result.options.export_format || 'sql';
        setExportFormat(fmt);
        setSqlOpts({
            export_format: fmt,
            schema_preset: result.options.schema_preset || 'master_siswas',
            table_name: result.options.table_name || 'master_siswas',
            sql_mode: result.options.sql_mode || 'insert',
            chunk_size: result.options.chunk_size || 250,
            filter_sheet: result.options.filter_sheet || 'all',
            include_warnings: result.options.include_warnings ?? true,
            include_errors: result.options.include_errors ?? false,
            include_timestamps: result.options.include_timestamps ?? true,
            tahun_ajaran: result.options.tahun_ajaran || '2025/2026',
            status_siswa: result.options.status_siswa || 'Aktif',
        });
    }, [result?.token, result?.options]);

    if (!result) return null;

    const tabRecap = result.tab_recap || [];
    const downloadUrl =
        exportFormat === 'sql'
            ? `/siswa/sql-generator/download-sql/${result.token}`
            : `/siswa/sql-generator/download-export/${result.token}?format=${exportFormat}`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(result.sql_preview || '');
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    const handleRebuild = () => {
        setRebuilding(true);
        router.post(`/siswa/sql-generator/rebuild-sql/${result.token}`, { ...sqlOpts, export_format: exportFormat }, {
            preserveScroll: true,
            onFinish: () => setRebuilding(false),
        });
    };

    return (
        <div className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-soft overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700/70 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Hasil Keluaran Data (SQL / CSV / XLSX)
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {result.sql_meta.included_count} baris disertakan
                            {exportFormat === 'sql' && ` dalam ${result.sql_meta.batch_count} batch`}
                            {result.sql_meta.excluded_count > 0 && ` • ${result.sql_meta.excluded_count} baris dikecualikan`}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-surface-900 border border-slate-200 dark:border-slate-700">
                            {FORMAT_OPTIONS.map((fmt) => (
                                <button
                                    key={fmt.key}
                                    type="button"
                                    onClick={() => setExportFormat(fmt.key)}
                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                        exportFormat === fmt.key
                                            ? 'bg-brand-600 text-white shadow-sm'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    {fmt.label}
                                </button>
                            ))}
                        </div>

                        {exportFormat === 'sql' && (
                            <button
                                type="button"
                                onClick={handleCopy}
                                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                {copied ? 'Tersalin ke Clipboard' : 'Salin Preview SQL'}
                            </button>
                        )}

                        <a
                            href={downloadUrl}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition-colors"
                        >
                            <i className="ph-duotone ph-download-simple text-base"></i>
                            Download File (.{exportFormat})
                        </a>
                    </div>
                </div>

                {/* Live Output Option Tuner */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-surface-900/60 border border-slate-200/80 dark:border-slate-700/70">
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Cakupan Tab</label>
                        <select
                            value={sqlOpts.filter_sheet}
                            onChange={(e) => setSqlOpts((prev) => ({ ...prev, filter_sheet: e.target.value }))}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-800 text-xs text-slate-800 dark:text-slate-100"
                        >
                            <option value="all">Semua Tab ({tabRecap.length})</option>
                            {tabRecap.map((t) => (
                                <option key={t.name} value={t.name}>{t.name} ({t.total})</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Preset Kolom</label>
                        <select
                            value={sqlOpts.schema_preset}
                            onChange={(e) =>
                                setSqlOpts((prev) => ({
                                    ...prev,
                                    schema_preset: e.target.value,
                                    table_name: e.target.value === 'master_siswas' ? 'master_siswas' : 'siswa',
                                }))
                            }
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-800 text-xs text-slate-800 dark:text-slate-100"
                        >
                            <option value="master_siswas">master_siswas (IAV)</option>
                            <option value="csv_columns">Kolom 1:1 CSV</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Nama Tabel</label>
                        <input
                            type="text"
                            disabled={exportFormat !== 'sql'}
                            value={sqlOpts.table_name}
                            onChange={(e) => setSqlOpts((prev) => ({ ...prev, table_name: e.target.value }))}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-800 text-xs text-slate-800 dark:text-slate-100 disabled:opacity-50"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Mode SQL</label>
                        <select
                            disabled={exportFormat !== 'sql'}
                            value={sqlOpts.sql_mode}
                            onChange={(e) => setSqlOpts((prev) => ({ ...prev, sql_mode: e.target.value }))}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-800 text-xs text-slate-800 dark:text-slate-100 disabled:opacity-50"
                        >
                            <option value="insert">INSERT INTO</option>
                            <option value="insert_ignore">INSERT IGNORE</option>
                            <option value="upsert">ON DUPLICATE UPDATE</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Baris / Batch</label>
                        <input
                            type="number"
                            min="1"
                            max="1000"
                            disabled={exportFormat !== 'sql'}
                            value={sqlOpts.chunk_size}
                            onChange={(e) => setSqlOpts((prev) => ({ ...prev, chunk_size: Number(e.target.value) || 250 }))}
                            className="w-full rounded-lg border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-800 text-xs text-slate-800 dark:text-slate-100 disabled:opacity-50"
                        />
                    </div>

                    <div className="flex flex-col justify-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={sqlOpts.include_warnings}
                                onChange={(e) => setSqlOpts((prev) => ({ ...prev, include_warnings: e.target.checked }))}
                                className="rounded text-brand-600 focus:ring-brand-500"
                            />
                            <span>Sertakan Warning</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={sqlOpts.include_errors}
                                onChange={(e) => setSqlOpts((prev) => ({ ...prev, include_errors: e.target.checked }))}
                                className="rounded text-rose-600 focus:ring-rose-500"
                            />
                            <span>Sertakan Error</span>
                        </label>
                    </div>

                    <div className="flex items-end">
                        <button
                            type="button"
                            disabled={rebuilding}
                            onClick={handleRebuild}
                            className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-900 dark:bg-brand-600 dark:hover:bg-brand-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                            {rebuilding ? 'Memperbarui...' : 'Terapkan Filter'}
                        </button>
                    </div>
                </div>
            </div>

            {exportFormat === 'sql' ? (
                <div className="bg-[#090B10] text-slate-100 p-4 overflow-x-auto max-h-[420px] overflow-y-auto">
                    <pre className="text-xs font-mono leading-relaxed whitespace-pre">
                        {result.sql_preview}
                    </pre>
                </div>
            ) : (
                <TabularOutputPreview tabularPreview={result.tabular_preview} format={exportFormat} />
            )}
        </div>
    );
}
