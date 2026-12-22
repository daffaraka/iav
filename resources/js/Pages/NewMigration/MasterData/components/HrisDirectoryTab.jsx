import React, { useMemo, useState } from 'react';
import DataTable from '../../../../Components/DataTable';

export default function HrisDirectoryTab({ employees }) {
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [linkFilter, setLinkFilter] = useState('ALL');

    const filteredEmployees = useMemo(() => {
        return (employees || []).filter((emp) => {
            if (statusFilter !== 'ALL') {
                const st = emp.st_kerja || 'KOSONG';
                if (st !== statusFilter) return false;
            }
            if (linkFilter === 'LINKED' && !emp.user) return false;
            if (linkFilter === 'UNLINKED' && emp.user) return false;
            return true;
        });
    }, [employees, statusFilter, linkFilter]);

    const columns = useMemo(
        () => [
            {
                accessorKey: 'nik',
                header: 'NIK / Kode Karyawan',
                cell: (info) => (
                    <div>
                        <div className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {info.getValue() || '-'}
                        </div>
                        <div className="text-[11px] text-slate-400">ID/PIN: {info.row.original.karyawan_id}</div>
                    </div>
                ),
            },
            {
                accessorKey: 'nama',
                header: 'Nama Lengkap',
                cell: (info) => (
                    <div>
                        <div className="font-semibold text-slate-800 dark:text-white">{info.getValue()}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            {info.row.original.email || 'Email belum diisi di HRIS'}
                        </div>
                    </div>
                ),
            },
            {
                accessorKey: 'unit',
                header: 'Unit (HRIS)',
                cell: (info) => info.getValue() || '-',
            },
            {
                id: 'jabatan_posisi',
                header: 'Jabatan / Posisi',
                accessorFn: (row) => row.posisi || row.jabatan || '-',
                cell: (info) => (
                    <div>
                        <div className="text-sm text-slate-800 dark:text-slate-200">{info.getValue()}</div>
                        {info.row.original.jabatan && info.row.original.posisi && (
                            <div className="text-[11px] text-slate-400">{info.row.original.jabatan}</div>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'st_kerja',
                header: 'Status Kerja',
                cell: (info) => {
                    const st = info.getValue() || 'KOSONG';
                    const badge =
                        st === 'AKTIF'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
                    return <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${badge}`}>{st}</span>;
                },
            },
            {
                id: 'iav_account',
                header: 'Akun Users IAV',
                cell: (info) => {
                    const linkedUser = info.row.original.user;
                    if (!linkedUser) {
                        return <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">Belum ada akun</span>;
                    }
                    return (
                        <div>
                            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                {linkedUser.name}
                            </div>
                            <div className="text-[11px] text-slate-400">@{linkedUser.username}</div>
                        </div>
                    );
                },
            },
        ],
        [],
    );

    const toolbarFilter = (
        <div className="flex flex-wrap items-center gap-2">
            <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-300 rounded-lg text-sm"
            >
                <option value="ALL">Semua Status Kerja</option>
                <option value="AKTIF">AKTIF</option>
                <option value="RESIGN">RESIGN</option>
                <option value="PENSIUN">PENSIUN</option>
                <option value="PASIF">PASIF</option>
                <option value="KOSONG">KOSONG</option>
            </select>
            <select
                value={linkFilter}
                onChange={(e) => setLinkFilter(e.target.value)}
                className="border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-300 rounded-lg text-sm"
            >
                <option value="ALL">Semua Status Akun</option>
                <option value="LINKED">Sudah Tertaut Users</option>
                <option value="UNLINKED">Belum Ada Akun Users</option>
            </select>
        </div>
    );

    return <DataTable columns={columns} data={filteredEmployees} toolbarFilter={toolbarFilter} />;
}
