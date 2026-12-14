import React, { useState, useMemo } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import DataTable from '../../Components/DataTable';
import ConfirmModal from '../../Components/ConfirmModal';
import PermissionFilterSelect from './Components/PermissionFilterSelect';

const COUNT_VARIANTS = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
    muted: 'bg-surface-100 text-slate-500 border-surface-200 dark:bg-slate-700/50 dark:text-slate-400 dark:border-slate-600',
};

function CountBadge({ count, label, variant }) {
    const colorClass = count > 0 ? COUNT_VARIANTS[variant] : COUNT_VARIANTS.muted;
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${colorClass}`}>
            {count} {label}
        </span>
    );
}

export default function RoleIndex({ roles = [], permissions = [], title }) {
    const { delete: destroy } = useForm();
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });
    const [selectedPermission, setSelectedPermission] = useState('');

    const handleDelete = (id) => setConfirmModal({ isOpen: true, id });

    const confirmDelete = () => {
        destroy(`/role/${confirmModal.id}`);
        setConfirmModal({ isOpen: false, id: null });
    };

    const permissionOptions = useMemo(() => {
        const roleCountByPermission = new Map();
        roles.forEach((role) => {
            (role.permissions || []).forEach((perm) => {
                roleCountByPermission.set(perm.id, (roleCountByPermission.get(perm.id) || 0) + 1);
            });
        });

        return permissions.map((perm) => ({
            value: perm.id,
            name: perm.name,
            roleCount: roleCountByPermission.get(perm.id) || 0,
        }));
    }, [roles, permissions]);

    const filteredRoles = useMemo(() => {
        if (!selectedPermission) return roles;
        return roles.filter((role) =>
            (role.permissions || []).some((perm) => String(perm.id) === String(selectedPermission))
        );
    }, [roles, selectedPermission]);

    const columns = useMemo(() => [
        {
            accessorKey: 'name',
            header: 'Nama Role',
            cell: (info) => (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-surface-100 dark:bg-slate-700/60 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-surface-200 dark:border-slate-600">
                    <i className="ph ph-shield-check text-brand-500 mr-1.5 text-sm"></i>
                    {info.getValue()}
                </span>
            ),
        },
        {
            accessorKey: 'users_count',
            header: 'Jumlah User',
            cell: (info) => <CountBadge count={info.getValue() ?? 0} label="User" variant="blue" />,
        },
        {
            accessorKey: 'permissions_count',
            header: 'Jumlah Permission',
            cell: (info) => <CountBadge count={info.getValue() ?? 0} label="Permission" variant="emerald" />,
        },
        {
            id: 'aksi',
            header: 'Aksi',
            cell: (info) => {
                const role = info.row.original;
                return (
                    <div className="flex items-center gap-1.5">
                        <Link
                            href={`/role/${role.id}/edit`}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 rounded-md transition-colors"
                            title="Edit"
                        >
                            <i className="ph ph-pencil-simple text-base"></i>
                        </Link>
                        <button
                            type="button"
                            onClick={() => handleDelete(role.id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors"
                            title="Hapus"
                        >
                            <i className="ph ph-trash text-base"></i>
                        </button>
                    </div>
                );
            },
        },
    ], []);

    return (
        <AuthenticatedLayout>
            <Head title={title || 'Manajemen Roles'} />

            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white">{title || 'Manajemen Roles'}</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Kelola daftar role dan hak akses sistem</p>
                </div>
                <Link
                    href="/role/create"
                    className="inline-flex items-center justify-center px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors"
                >
                    <i className="ph ph-plus mr-2"></i>
                    Tambah Role
                </Link>
            </div>

            <DataTable
                key={selectedPermission || 'all'}
                columns={columns}
                data={filteredRoles}
                toolbarFilter={
                    <PermissionFilterSelect
                        options={permissionOptions}
                        value={selectedPermission}
                        onChange={setSelectedPermission}
                    />
                }
            />

            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ isOpen: false, id: null })}
                onConfirm={confirmDelete}
                title="Hapus Role?"
                message="Role yang dihapus tidak dapat dikembalikan."
            />
        </AuthenticatedLayout>
    );
}
