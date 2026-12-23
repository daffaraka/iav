import React, { useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTable from '@/Components/DataTable';
import EscalationStatusBadge from './Components/EscalationStatusBadge';

const FILTER_TABS = [
    { key: 'all', label: 'Semua' },
    { key: 'pending_review', label: 'Menunggu Tinjauan' },
    { key: 'accepted', label: 'Ditangani BPS' },
    { key: 'returned', label: 'Dikembalikan' },
    { key: 'resolved', label: 'Selesai' },
];

export default function AqrEscalationIndex({
    escalations = [],
    counts = {},
    activeStatus = 'all',
    reasonOptions = {},
}) {
    const handleTabChange = (statusKey) => {
        router.get(
            '/dashboard/aqr/eskalasi',
            statusKey === 'all' ? {} : { status: statusKey },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    const columns = useMemo(
        () => [
            {
                header: 'Tiket',
                accessorFn: (row) => `${row.tiket?.no_tiket || ''} ${row.tiket?.judul_kendala || ''}`,
                id: 'tiket_info',
                cell: (info) => {
                    const row = info.row.original;
                    return (
                        <div className="min-w-[200px] whitespace-normal">
                            <div className="font-semibold text-slate-800 dark:text-white">
                                #{row.tiket?.no_tiket || '-'}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                {row.tiket?.judul_kendala || '-'}
                            </div>
                        </div>
                    );
                },
            },
            {
                header: 'Asal Unit & Pengaju',
                accessorFn: (row) => `${row.tiket?.lokasi_sekolah || ''} ${row.escalated_by?.name || ''}`,
                id: 'unit_pengaju',
                cell: (info) => {
                    const row = info.row.original;
                    return (
                        <div>
                            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                {row.escalated_by?.name || '-'}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                {row.tiket?.jenjang || ''} {row.tiket?.lokasi_sekolah || '-'}
                            </div>
                        </div>
                    );
                },
            },
            {
                header: 'Alasan Eskalasi',
                accessorKey: 'reason_code',
                cell: (info) => {
                    const row = info.row.original;
                    return (
                        <div className="max-w-xs whitespace-normal">
                            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                {reasonOptions[row.reason_code] || row.reason_code}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                                {row.reason_detail}
                            </div>
                        </div>
                    );
                },
            },
            {
                header: 'Status Eskalasi',
                accessorKey: 'status',
                cell: (info) => <EscalationStatusBadge status={info.getValue()} />,
            },
            {
                header: 'PIC BPS',
                accessorFn: (row) => row.handled_by?.name || '-',
                id: 'pic_bps',
                cell: (info) => (
                    <span className="text-sm text-slate-700 dark:text-slate-300">
                        {info.getValue()}
                    </span>
                ),
            },
            {
                header: 'Tanggal Ajuan',
                accessorKey: 'created_at',
                cell: (info) =>
                    new Intl.DateTimeFormat('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                    }).format(new Date(info.getValue())),
            },
            {
                header: 'Aksi',
                id: 'actions',
                enableSorting: false,
                cell: (info) => (
                    <div className="flex justify-end">
                        <Link
                            href={`/dashboard/aqr/tiket/${info.row.original.tiket_id}/edit`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:hover:bg-brand-500/25 transition-colors"
                        >
                            Tinjau Tiket
                        </Link>
                    </div>
                ),
            },
        ],
        [reasonOptions]
    );

    return (
        <AuthenticatedLayout>
            <Head title="Antrian Eskalasi BPS" />

            <div className="w-full min-w-0 max-w-[1680px] 2xl:max-w-[1920px] mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                            Antrian Eskalasi ke BPS
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Daftar kendala unit sekolah yang dieskalasikan untuk ditinjau dan ditangani tim BPS.
                        </p>
                    </div>

                    <Link
                        href="/dashboard/aqr/tiket"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-slate-700 dark:text-slate-200 hover:bg-surface-50 dark:hover:bg-surface-700 transition-colors"
                    >
                        <i className="ph-duotone ph-ticket text-base"></i>
                        Semua Tiket AQR
                    </Link>
                </div>

                <div className="flex flex-wrap gap-2">
                    {FILTER_TABS.map((tab) => {
                        const isActive = activeStatus === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => handleTabChange(tab.key)}
                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                    isActive
                                        ? 'bg-brand-600 text-white shadow-sm'
                                        : 'bg-white dark:bg-surface-800 text-slate-600 dark:text-slate-300 border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-700'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`px-1.5 py-0.5 rounded-md text-[11px] ${
                                        isActive
                                            ? 'bg-white/20 text-white'
                                            : 'bg-surface-100 dark:bg-surface-700 text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    {counts[tab.key] ?? 0}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <DataTable
                    columns={columns}
                    data={escalations}
                    searchable={true}
                    searchPlaceholder="Cari nomor tiket, unit, pengaju, atau alasan..."
                />
            </div>
        </AuthenticatedLayout>
    );
}
