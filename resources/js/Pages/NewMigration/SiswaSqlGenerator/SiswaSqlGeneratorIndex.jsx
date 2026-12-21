import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import UploadConfigPanel from './components/UploadConfigPanel';
import SummaryStatsBar from './components/SummaryStatsBar';
import TabRecapTable from './components/TabRecapTable';
import InconsistencyReportPanel from './components/InconsistencyReportPanel';
import DataPreviewTable from './components/DataPreviewTable';
import SqlOutputPanel from './components/SqlOutputPanel';

export default function SiswaSqlGeneratorIndex({ defaultOptions = {}, result = null }) {
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedTab, setSelectedTab] = useState('all');

    const { data, setData, post, processing, errors } = useForm({
        file: null,
        gender_format: defaultOptions.gender_format ?? 'full',
        phone_format: defaultOptions.phone_format ?? 'local',
        date_order: defaultOptions.date_order ?? 'auto',
        schema_preset: defaultOptions.schema_preset ?? 'master_siswas',
        export_format: defaultOptions.export_format ?? 'sql',
        table_name: defaultOptions.table_name ?? 'master_siswas',
        sql_mode: defaultOptions.sql_mode ?? 'insert',
        chunk_size: defaultOptions.chunk_size ?? 250,
        include_warnings: defaultOptions.include_warnings ?? true,
        include_errors: defaultOptions.include_errors ?? false,
        include_timestamps: defaultOptions.include_timestamps ?? true,
        tahun_ajaran: defaultOptions.tahun_ajaran ?? '2025/2026',
        status_siswa: defaultOptions.status_siswa ?? 'Aktif',
        default_sekolah_id: defaultOptions.default_sekolah_id ?? 1,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        setStatusFilter('all');
        setSelectedTab('all');
        post('/siswa/sql-generator/process', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Generator SQL Data Siswa" />

            <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto min-w-0 space-y-5">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Generator SQL Data Siswa All Jenjang (CSV / XLSX)
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Upload workbook multi-tab (KB, TK, SD, SMP, SMA) atau CSV satuan untuk audit kelengkapan per tab, normalisasi format, dan ekspor SQL massal.
                        </p>
                    </div>

                    <Link
                        href="/siswa"
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shrink-0"
                    >
                        Kembali ke Data Siswa
                    </Link>
                </div>

                {/* Upload & Normalization Config */}
                <UploadConfigPanel
                    data={data}
                    setData={setData}
                    errors={errors}
                    processing={processing}
                    onSubmit={handleSubmit}
                    hasResult={Boolean(result)}
                />

                {/* Results Section */}
                {result && (
                    <div className="space-y-5">
                        <SummaryStatsBar summary={result.summary} />

                        <TabRecapTable
                            tabRecap={result.tab_recap}
                            selectedTab={selectedTab}
                            onSelectTab={setSelectedTab}
                        />

                        <InconsistencyReportPanel
                            summary={result.summary}
                            token={result.token}
                            onSelectStatusFilter={setStatusFilter}
                        />

                        <DataPreviewTable
                            rows={result.rows}
                            tabRecap={result.tab_recap}
                            selectedTab={selectedTab}
                            onSelectTab={setSelectedTab}
                            statusFilter={statusFilter}
                            onStatusFilterChange={setStatusFilter}
                        />

                        <SqlOutputPanel result={result} />
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
