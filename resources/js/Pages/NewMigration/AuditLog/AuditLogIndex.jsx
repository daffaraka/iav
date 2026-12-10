import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import AuditLogStatsCards from './Components/AuditLogStatsCards';
import AuditLogFilterBar from './Components/AuditLogFilterBar';
import AuditLogTable from './Components/AuditLogTable';
import AuditLogDetailDrawer from './Components/AuditLogDetailDrawer';

const VIEW_MODES = [
    { key: 'combined', label: 'Gabungan' },
    { key: 'human', label: 'Bahasa Awam' },
    { key: 'developer', label: 'Teknis Developer' },
];

export default function AuditLogIndex({ logs, stats, filters, filterOptions, permissions }) {
    const [viewMode, setViewMode] = useState('combined');
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [localFilters, setLocalFilters] = useState({
        search: filters?.search || '',
        module: filters?.module || '',
        severity: filters?.severity || '',
        device_type: filters?.device_type || '',
        ip_address: filters?.ip_address || '',
        actor_unit: filters?.actor_unit || '',
        batch_key: filters?.batch_key || '',
        date_from: filters?.date_from || '',
        date_to: filters?.date_to || '',
    });

    const navigateWithFilters = (nextParams) => {
        const cleaned = Object.fromEntries(
            Object.entries(nextParams).filter(([, value]) => value !== '' && value !== null && value !== undefined)
        );

        router.get('/audit-log', cleaned, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleFieldChange = (field, value, submitImmediately = false) => {
        const updated = { ...localFilters, [field]: value };
        setLocalFilters(updated);

        if (submitImmediately) {
            navigateWithFilters({
                ...updated,
                sort: filters?.sort || 'created_at',
                direction: filters?.direction || 'desc',
            });
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        navigateWithFilters({
            ...localFilters,
            sort: filters?.sort || 'created_at',
            direction: filters?.direction || 'desc',
        });
    };

    const handleReset = () => {
        const empty = {
            search: '',
            module: '',
            severity: '',
            device_type: '',
            ip_address: '',
            actor_unit: '',
            batch_key: '',
            date_from: '',
            date_to: '',
        };
        setLocalFilters(empty);
        navigateWithFilters({});
    };

    const handleSort = (sortKey) => {
        const nextDirection =
            filters?.sort === sortKey && filters?.direction === 'desc' ? 'asc' : 'desc';
        navigateWithFilters({ ...localFilters, sort: sortKey, direction: nextDirection });
    };

    const handleQuickFilter = (patch) => {
        const updated = { ...localFilters, ...patch };
        setLocalFilters(updated);
        setSelectedRecord(null);
        navigateWithFilters({
            ...updated,
            sort: filters?.sort || 'created_at',
            direction: filters?.direction || 'desc',
        });
    };

    const exportUrl = (() => {
        const params = new URLSearchParams(
            Object.entries(localFilters).filter(([, value]) => value !== '')
        ).toString();
        return params ? `/audit-log/export?${params}` : '/audit-log/export';
    })();

    return (
        <AuthenticatedLayout>
            <Head title="Audit Log Operasional" />

            <div className="w-full min-w-0 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Audit Log Aktivitas Operasional
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Pemantauan perubahan data, akses pengguna, alamat IP, dan perangkat dengan format bahasa awam serta teknis developer.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-lg bg-surface-100 dark:bg-surface-800 p-1 border border-surface-200 dark:border-slate-700">
                            {VIEW_MODES.map((mode) => (
                                <button
                                    key={mode.key}
                                    type="button"
                                    onClick={() => setViewMode(mode.key)}
                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                        viewMode === mode.key
                                            ? 'bg-brand-600 text-white shadow-sm'
                                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    {mode.label}
                                </button>
                            ))}
                        </div>

                        {permissions?.can_export && (
                            <a
                                href={exportUrl}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-surface-200 dark:border-slate-700 bg-white dark:bg-surface-800 text-slate-700 dark:text-slate-200 hover:bg-surface-50 dark:hover:bg-surface-700 transition-colors"
                            >
                                Ekspor CSV
                            </a>
                        )}
                    </div>
                </div>

                <AuditLogStatsCards stats={stats} />

                <AuditLogFilterBar
                    localFilters={localFilters}
                    filterOptions={filterOptions}
                    canViewAllUnits={Boolean(permissions?.can_view_all_units)}
                    onFieldChange={handleFieldChange}
                    onSubmit={handleSubmit}
                    onReset={handleReset}
                />

                <AuditLogTable
                    rows={logs?.data || []}
                    viewMode={viewMode}
                    sort={filters?.sort || 'created_at'}
                    direction={filters?.direction || 'desc'}
                    onSort={handleSort}
                    onSelectRow={setSelectedRecord}
                />

                {logs?.links && logs.links.length > 3 && (
                    <div className="pt-2">
                        <Pagination links={logs.links} />
                    </div>
                )}
            </div>

            <AuditLogDetailDrawer
                record={selectedRecord}
                defaultTab={viewMode === 'developer' ? 'developer' : 'human'}
                onClose={() => setSelectedRecord(null)}
                onQuickFilter={handleQuickFilter}
            />
        </AuthenticatedLayout>
    );
}
