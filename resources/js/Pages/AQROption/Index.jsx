import React, { useState, useMemo } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import DataTable from '../../Components/DataTable';
import ConfirmModal from '../../Components/ConfirmModal';
import {
    formatSignedScore,
    getLevelTheme,
    resolveLevelNumberFromLabel,
} from '../AQR/UrgencyDemo/Components/urgencyBadgeStyles';

const SHOW_ML_URGENCY_UI = true;

function buildAqrOptionColumns(onDelete) {
    return [
        {
            accessorKey: 'nama_option',
            header: 'Nama Option',
            cell: (info) => (
                <div>
                    <div className="text-sm font-semibold text-slate-800 dark:text-white">{info.getValue()}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                        Fokus: {info.row.original.jenjang_fokus || 'SD,SMP,SMA'}
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'kategori_pic',
            header: 'Kategori PIC',
            cell: (info) => {
                const val = info.getValue();
                let colorClass = 'border-surface-200 bg-surface-50 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300';
                if (val === 'Kepala Sekolah') colorClass = 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300';
                if (val === 'Kepala TU') colorClass = 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300';
                if (val === 'Psikolog') colorClass = 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300';

                return <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium border ${colorClass}`}>{val}</span>;
            },
        },
        {
            accessorKey: 'departement_name',
            header: 'Departemen BPS',
            cell: (info) => {
                const val = info.getValue();
                if (!val) {
                    return (
                        <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                            Eksklusif PIC (Psikolog)
                        </span>
                    );
                }
                return (
                    <span className="inline-flex px-2.5 py-1 rounded-md text-xs font-medium border border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {val}
                    </span>
                );
            },
        },
        {
            id: 'tiket_sd_sma',
            header: 'Tiket SD–SMA',
            accessorFn: (row) => row.ticket_stats?.total_sd_sma ?? 0,
            cell: (info) => {
                const stats = info.row.original.ticket_stats;
                return (
                    <div className="text-xs">
                        <span className="font-bold text-slate-800 dark:text-white">{info.getValue()} tiket</span>
                        {stats && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                SD:{stats.sd_count} • SMP:{stats.smp_count} • SMA:{stats.sma_count}
                            </div>
                        )}
                    </div>
                );
            },
        },
        ...(SHOW_ML_URGENCY_UI
            ? [
                  {
                      accessorKey: 'urgency_score',
                      header: 'Skor Urgensi [-1..1]',
                      cell: (info) => {
                          const score = Number(info.getValue() ?? 0);
                          const levelLabel = info.row.original.scale?.label || info.row.original.urgency_level || 'Level 3 - Sedang';
                          const levelNum = info.row.original.scale?.level || resolveLevelNumberFromLabel(levelLabel);
                          const theme = getLevelTheme(levelNum);

                          return (
                              <div className="flex items-center gap-2">
                                  <span className={`font-mono text-xs font-bold ${theme.text}`}>
                                      {formatSignedScore(score, 3)}
                                  </span>
                                  <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-bold border ${theme.badge}`}>
                                      {levelLabel}
                                  </span>
                              </div>
                          );
                      },
                  },
              ]
            : []),
        {
            accessorKey: 'is_aktif',
            header: 'Aktif',
            cell: (info) =>
                info.getValue() ? (
                    <span className="inline-flex px-2 py-1 rounded-md bg-slate-800 text-white dark:bg-white dark:text-slate-800 text-xs font-semibold">Aktif</span>
                ) : (
                    <span className="inline-flex px-2 py-1 rounded-md bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 text-xs font-semibold">Tidak Aktif</span>
                ),
        },
        {
            id: 'aksi',
            header: 'Aksi',
            cell: (info) => {
                const option = info.row.original;
                return (
                    <div className="flex items-center gap-2">
                        <Link
                            href={`/aqr-option/${option.id}/edit`}
                            className="p-2 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 rounded-md transition-colors"
                            title="Edit"
                        >
                            <i className="ph ph-pencil-simple text-lg" />
                        </Link>
                        <button
                            type="button"
                            onClick={() => onDelete(option.id)}
                            className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-md transition-colors"
                            title="Hapus"
                        >
                            <i className="ph ph-trash text-lg" />
                        </button>
                    </div>
                );
            },
        },
    ];
}

export default function Index({ aqrOptions = [] }) {
    const { delete: destroy } = useForm();
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null });

    const handleDelete = (id) => setConfirmModal({ isOpen: true, id });

    const confirmDelete = () => {
        destroy(`/aqr-option/${confirmModal.id}`);
        setConfirmModal({ isOpen: false, id: null });
    };

    const columns = useMemo(() => buildAqrOptionColumns(handleDelete), []);

    return (
        <AuthenticatedLayout>
            <Head title="AQR Option" />

            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
                        {SHOW_ML_URGENCY_UI ? 'Data AQR Option & Skor Urgensi' : 'Data AQR Option'}
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {SHOW_ML_URGENCY_UI
                            ? 'Kelola opsi masalah sekolah beserta pengukuran urgensi turunan AQR [-1 s/d +1]'
                            : 'Kelola daftar opsi kategori permasalahan layanan AQR'}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    {SHOW_ML_URGENCY_UI && (
                        <Link
                            href="/dashboard/aqr/urgency-demo"
                            className="inline-flex items-center justify-center px-4 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg text-sm font-semibold transition-colors"
                        >
                            <i className="ph-duotone ph-pulse mr-2" />
                            Demo Measurement Urgensi
                        </Link>
                    )}
                    <Link
                        href="/aqr-option/create"
                        className="inline-flex items-center justify-center px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors"
                    >
                        <i className="ph ph-plus mr-2" />
                        Tambah Option
                    </Link>
                </div>
            </div>

            <DataTable columns={columns} data={aqrOptions || []} />

            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ isOpen: false, id: null })}
                onConfirm={confirmDelete}
                title="Hapus AQR Option?"
                message="AQR Option yang dihapus tidak dapat dikembalikan."
            />
        </AuthenticatedLayout>
    );
}
