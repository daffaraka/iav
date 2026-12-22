import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import MonitoringSummaryCards from './components/MonitoringSummaryCards';
import TableTabSelector from './components/TableTabSelector';
import ActiveTableToolbar from './components/ActiveTableToolbar';
import RawDataTable from './components/RawDataTable';
import RawJsonMonitorPanel from './components/RawJsonMonitorPanel';
import RowDetailModal from './components/RowDetailModal';
import DeleteConfirmationModal from './components/DeleteConfirmationModal';
import { useOperasionalState } from './components/useOperasionalState';

export default function OperasionalIndex({
    tablesCatalog = [],
    monitoringSummary = {},
    categories = {},
    queryParams = {},
    activeTable = null,
}) {
    const { errors } = usePage().props;
    const state = useOperasionalState({ queryParams, activeTable });
    const errorMessages = Object.values(errors || {}).filter(Boolean);

    return (
        <AuthenticatedLayout>
            <Head title="Operasional - Manajemen All Data" />

            <div className="w-full min-w-0 space-y-6">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                        Operasional — Manajemen Data Modul
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Pantau data mentah (raw) seluruh modul aplikasi dan hapus data langsung tanpa membuka database. Tabel core aplikasi (migrations, permissions, users) otomatis terlindungi.
                    </p>
                </div>

                {errorMessages.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 space-y-1">
                        {errorMessages.map((msg, idx) => (
                            <p key={idx} className="font-semibold">{msg}</p>
                        ))}
                    </div>
                )}

                <MonitoringSummaryCards summary={monitoringSummary} activeTableMeta={activeTable?.meta} />

                <TableTabSelector
                    tablesCatalog={tablesCatalog}
                    categories={categories}
                    activeCategory={queryParams.category || 'all'}
                    activeTableName={state.activeTableName}
                    isLoading={state.isLoadingTable}
                    onSelectCategory={state.handleSelectCategory}
                    onSelectTable={state.handleSelectTable}
                />

                <div className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-softer overflow-hidden">
                    <ActiveTableToolbar
                        meta={activeTable?.meta}
                        search={state.searchInput}
                        onSearchChange={state.handleSearchChange}
                        perPage={activeTable?.pagination?.per_page || queryParams.per_page || 15}
                        onPerPageChange={(size) => state.loadQuery({ per_page: size, page: 1 })}
                        viewMode={state.viewMode}
                        onViewModeChange={state.setViewMode}
                        autoMonitor={state.autoMonitor}
                        onToggleAutoMonitor={() => state.setAutoMonitor((prev) => !prev)}
                        onRefresh={() => state.loadQuery({}, ['activeTable', 'tablesCatalog', 'monitoringSummary'])}
                        isLoading={state.isLoadingTable}
                        selectedCount={state.selectedRowKeys.length}
                        onOpenBulkDelete={() => state.setDeleteModal({ type: 'bulk', rowKeys: state.selectedRowKeys })}
                        onOpenTruncate={() => state.setDeleteModal({ type: 'truncate' })}
                    />

                    {state.viewMode === 'table' && (
                        <RawDataTable
                            activeTable={activeTable}
                            sortBy={activeTable?.sort?.sort_by}
                            sortDir={activeTable?.sort?.sort_dir}
                            onSortChange={state.handleSortChange}
                            onPageChange={(page) => state.loadQuery({ page })}
                            selectedRowUids={state.selectedRowUids}
                            onToggleRowSelection={state.handleToggleRowSelection}
                            onToggleSelectAllPage={state.handleToggleSelectAllPage}
                            onInspectRow={state.setInspectRow}
                            onRequestDeleteRow={(row) => state.setDeleteModal({ type: 'single', rowKey: row.row_key })}
                        />
                    )}

                    {state.viewMode === 'raw' && <RawJsonMonitorPanel activeTable={activeTable} />}
                </div>
            </div>

            <RowDetailModal
                row={state.inspectRow}
                tableName={state.activeTableName}
                onClose={() => state.setInspectRow(null)}
            />

            <DeleteConfirmationModal
                modalState={state.deleteModal}
                tableMeta={activeTable?.meta}
                referencedBy={activeTable?.referenced_by || []}
                processing={state.isDeleting}
                onCancel={() => state.setDeleteModal(null)}
                onConfirm={state.handleConfirmDelete}
            />
        </AuthenticatedLayout>
    );
}
