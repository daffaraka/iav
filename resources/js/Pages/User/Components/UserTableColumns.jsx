import React from 'react';
import { Link } from '@inertiajs/react';
import {
    JabatanBadge,
    DepartemenBadge,
    UnitBadge,
    JenjangBadge,
    RoleBadge,
} from '../../../Components/TableBadges';

export function buildUserColumns(onDelete) {
    return [
        {
            accessorKey: 'kode_karyawan',
            header: 'NIK / Kode Karyawan',
            cell: (info) => info.getValue() || '-',
        },
        {
            accessorKey: 'name',
            header: 'Nama',
            cell: (info) => (
                <div className="text-sm font-semibold text-slate-800 dark:text-white">
                    {info.getValue()}
                </div>
            ),
        },
        {
            accessorKey: 'email',
            header: 'Email',
        },
        {
            accessorKey: 'jabatan',
            header: 'Jabatan / Posisi',
            cell: (info) => <JabatanBadge jabatan={info.getValue()} />,
        },
        {
            accessorKey: 'departemen',
            header: 'Departemen',
            cell: (info) => (
                <DepartemenBadge
                    departemen={info.getValue()}
                    jabatan={info.row.original.jabatan}
                />
            ),
        },
        {
            accessorKey: 'unit',
            header: 'Unit',
            cell: (info) => <UnitBadge unit={info.getValue()} />,
        },
        {
            accessorKey: 'jenjang',
            header: 'Jenjang',
            cell: (info) => <JenjangBadge jenjang={info.getValue()} />,
        },
        {
            accessorKey: 'roles',
            header: 'Role System',
            cell: (info) => <RoleBadge roles={info.getValue()} />,
        },
        {
            id: 'wali_kelas',
            header: 'Wali Kelas',
            cell: (info) => {
                const user = info.row.original;
                const isGuru =
                    user.roles &&
                    user.roles.some(
                        (r) => r.name === 'guru' || r.name === 'wali-kelas',
                    );
                if (isGuru) {
                    return (
                        <span className="inline-flex px-2 py-1 rounded border border-danger-200 text-danger-700 dark:border-danger-500/30 dark:text-danger-400 text-xs font-semibold">
                            {(user.kelas || '') + (user.sub_kelas || '')}
                        </span>
                    );
                }
                return '-';
            },
        },
        {
            accessorKey: 'st_kerja',
            header: 'Status Kerja',
            cell: (info) => {
                const user = info.row.original;
                const status = info.getValue() || (user.is_active ? 'AKTIF' : 'NON-AKTIF');
                const isAktif = Boolean(user.is_active);
                const badgeClass = isAktif
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                    : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400';
                return (
                    <div className="flex items-center gap-1.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${badgeClass}`}>
                            {status}
                        </span>
                        {!user.is_hris_managed && (
                            <span className="inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                Lokal
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'aksi',
            header: 'Aksi',
            cell: (info) => {
                const user = info.row.original;
                return (
                    <div className="flex items-center gap-2">
                        <Link
                            href={`/user/${user.id}`}
                            className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors"
                            title="Detail"
                        >
                            <i className="ph ph-eye text-lg"></i>
                        </Link>
                        <Link
                            href={`/user/${user.id}/edit`}
                            className="p-2 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 rounded-lg transition-colors"
                            title="Edit"
                        >
                            <i className="ph ph-pencil-simple text-lg"></i>
                        </Link>
                        <button
                            type="button"
                            onClick={() => onDelete(user.id)}
                            className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Hapus"
                        >
                            <i className="ph ph-trash text-lg"></i>
                        </button>
                    </div>
                );
            },
        },
    ];
}
