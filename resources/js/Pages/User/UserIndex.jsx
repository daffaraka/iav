import React, { useState, useMemo, useCallback } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import DataTable from '../../Components/DataTable';
import ConfirmModal from '../../Components/ConfirmModal';
import UserSummaryCards from './Components/UserSummaryCards';
import UserFilterBar from './Components/UserFilterBar';
import { buildUserColumns } from './Components/UserTableColumns';
import {
    INITIAL_USER_FILTERS,
    buildFieldOptions,
    filterUsers,
} from './Components/userFilterUtils';

const STATUS_LABELS = {
    active: 'User Aktif',
    inactive: 'User Non-Aktif',
    hris: 'Tertaut HRIS',
};

export default function UserIndex({ users = [], summary = null, title }) {
    const { delete: destroy } = useForm();
    const [statusFilter, setStatusFilter] = useState('all');
    const [attrFilters, setAttrFilters] = useState(INITIAL_USER_FILTERS);
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });

    const handleDelete = useCallback((id) => {
        setConfirmModal({ isOpen: true, id });
    }, []);

    const confirmDelete = () => {
        destroy(`/user/${confirmModal.id}`);
        setConfirmModal({ isOpen: false, id: null });
    };

    const filterOptions = useMemo(() => ({
        unit: buildFieldOptions(users, 'unit'),
        jenjang: buildFieldOptions(users, 'jenjang'),
        jabatan: buildFieldOptions(users, 'jabatan'),
    }), [users]);

    const filteredUsers = useMemo(
        () => filterUsers(users, statusFilter, attrFilters),
        [users, statusFilter, attrFilters]
    );

    const handleAttrChange = useCallback((field, value) => {
        setAttrFilters((prev) => ({ ...prev, [field]: value }));
    }, []);

    const handleResetAll = useCallback(() => {
        setStatusFilter('all');
        setAttrFilters(INITIAL_USER_FILTERS);
    }, []);

    const columns = useMemo(() => buildUserColumns(handleDelete), [handleDelete]);
    const tableKey = `${statusFilter}|${attrFilters.unit}|${attrFilters.jenjang}|${attrFilters.jabatan}`;

    const toolbarFilter =
        statusFilter !== 'all' ? (
            <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-500/30 transition-colors"
            >
                <span>Filter: {STATUS_LABELS[statusFilter]}</span>
                <i className="ph ph-x text-xs"></i>
            </button>
        ) : null;

    return (
        <AuthenticatedLayout>
            <Head title={title || 'Manajemen User'} />

            <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto">
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
                            {title || 'Manajemen User'}
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Kelola pengguna dan hak akses sistem
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href="/master-data/hris"
                            className="inline-flex items-center justify-center px-4 py-2 bg-surface-100 hover:bg-surface-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-sm font-semibold transition-colors"
                        >
                            <i className="ph-duotone ph-arrows-clockwise mr-2"></i>
                            Sinkronisasi HRIS
                        </Link>
                        <Link
                            href="/user/create"
                            className="inline-flex items-center justify-center px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors"
                        >
                            <i className="ph ph-plus mr-2"></i>
                            Tambah User
                        </Link>
                    </div>
                </div>

                <UserSummaryCards
                    summary={summary}
                    users={users}
                    activeFilter={statusFilter}
                    onFilterChange={setStatusFilter}
                />

                <UserFilterBar
                    filters={attrFilters}
                    options={filterOptions}
                    statusFilter={statusFilter}
                    onChange={handleAttrChange}
                    onReset={handleResetAll}
                />

                <DataTable
                    key={tableKey}
                    columns={columns}
                    data={filteredUsers}
                    toolbarFilter={toolbarFilter}
                />

                <ConfirmModal
                    isOpen={confirmModal.isOpen}
                    onClose={() => setConfirmModal({ isOpen: false, id: null })}
                    onConfirm={confirmDelete}
                    title="Hapus User?"
                    message="Data user yang dihapus tidak dapat dikembalikan."
                />
            </div>
        </AuthenticatedLayout>
    );
}
