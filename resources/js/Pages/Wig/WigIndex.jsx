import React, { useState, useMemo } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTable from '@/Components/DataTable';
import ConfirmModal from '@/Components/ConfirmModal';
import WigStatusBadge from './Components/WigStatusBadge';
import WigMetricCards from './Components/WigMetricCards';
import { Target, Plus, Filter, Eye, Edit, Trash2, Calendar, Building2 } from 'lucide-react';

const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
        return new Date(dateStr).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    } catch {
        return dateStr;
    }
};

export default function WigIndex({
    wigs = [],
    departements = [],
    totalWigs = 0,
    activeWigs = 0,
    averageProgress = 0,
    filters = {}
}) {
    const { auth } = usePage().props;
    const [selectedDept, setSelectedDept] = useState(filters?.departement_id ? String(filters.departement_id) : '');
    const [confirmModal, setConfirmModal] = useState({ isOpen: false, id: null, title: '' });
    const [isDeleting, setIsDeleting] = useState(false);

    const rawWigs = useMemo(() => {
        return Array.isArray(wigs) ? wigs : (wigs?.data || []);
    }, [wigs]);

    const filteredWigs = useMemo(() => {
        if (!selectedDept) return rawWigs;
        return rawWigs.filter(w => String(w.departement_id) === String(selectedDept));
    }, [rawWigs, selectedDept]);

    const handleDelete = (wig) => {
        setConfirmModal({
            isOpen: true,
            id: wig.id,
            title: wig.judul_wig || 'WIG'
        });
    };

    const confirmDelete = () => {
        if (!confirmModal.id) return;
        setIsDeleting(true);
        router.delete(`/wig/${confirmModal.id}`, {
            preserveScroll: true,
            preserveState: true,
            only: ['wigs', 'totalWigs', 'activeWigs', 'averageProgress'],
            onFinish: () => {
                setIsDeleting(false);
                setConfirmModal({ isOpen: false, id: null, title: '' });
            }
        });
    };

    const columns = useMemo(() => [
        {
            accessorKey: 'judul_wig',
            header: 'Judul WIG & Deskripsi',
            cell: (info) => {
                const wig = info.row.original;
                return (
                    <div className="max-w-md">
                        <Link
                            href={`/wig/${wig.id}`}
                            className="font-semibold text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 transition-colors block text-sm"
                        >
                            {wig.judul_wig}
                        </Link>
                        {wig.deskripsi_wig && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5" title={wig.deskripsi_wig}>
                                {wig.deskripsi_wig}
                            </p>
                        )}
                    </div>
                );
            }
        },
        {
            id: 'departemen',
            header: 'Departemen',
            accessorFn: (row) => row.deptartement?.nama_dept || row.departement?.nama_dept || '-',
            cell: (info) => (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-slate-700">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    {info.getValue()}
                </span>
            )
        },
        {
            id: 'periode',
            header: 'Periode',
            cell: (info) => {
                const wig = info.row.original;
                return (
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatDate(wig.tanggal_mulai_wig)} - {formatDate(wig.tanggal_berakhir_wig)}</span>
                    </div>
                );
            }
        },
        {
            accessorKey: 'bobot_kpi',
            header: 'Bobot KPI',
            cell: (info) => (
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {info.getValue() ?? 100}%
                </span>
            )
        },
        {
            id: 'total_progress',
            header: 'Progress',
            cell: (info) => {
                const wig = info.row.original;
                const progress = parseFloat(wig.total_progress || 0);
                return (
                    <div className="w-32">
                        <div className="flex justify-between items-center text-xs mb-1">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">{progress.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                    progress >= 100 ? 'bg-emerald-500' : progress >= 50 ? 'bg-brand-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                        </div>
                    </div>
                );
            }
        },
        {
            accessorKey: 'status_wig',
            header: 'Status',
            cell: (info) => <WigStatusBadge status={info.getValue()} />
        },
        {
            id: 'aksi',
            header: 'Aksi',
            cell: (info) => {
                const wig = info.row.original;
                return (
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <Link
                            href={`/wig/${wig.id}`}
                            className="p-1.5 text-blue-600 bg-blue-50 hover:bg-blue-100 hover:text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-500/20 rounded-lg border border-blue-200 dark:border-blue-500/30 transition-all shadow-xs"
                            title="Lihat Detail WIG"
                        >
                            <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                            href={`/wig/${wig.id}/edit`}
                            className="p-1.5 text-amber-600 bg-amber-50 hover:bg-amber-100 hover:text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 dark:hover:bg-amber-500/20 rounded-lg border border-amber-200 dark:border-amber-500/30 transition-all shadow-xs"
                            title="Edit WIG"
                        >
                            <Edit className="w-4 h-4" />
                        </Link>
                        <button
                            type="button"
                            onClick={() => handleDelete(wig)}
                            className="p-1.5 text-rose-600 bg-rose-50 hover:bg-rose-100 hover:text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 rounded-lg border border-rose-200 dark:border-rose-500/30 transition-all shadow-xs"
                            title="Hapus WIG"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                );
            }
        }
    ], []);

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="Wildly Important Goals (WIG)" />

            <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
                {/* Header Title & CTA */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                            <Target className="w-8 h-8 text-brand-500" />
                            Wildly Important Goals
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 mt-1">
                            Kelola dan pantau sasaran strategis terpenting organisasi (4DX).
                        </p>
                    </div>
                    <Link
                        href="/wig/create"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-xl transition-all shadow-lg shadow-brand-500/25"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Tambah WIG</span>
                    </Link>
                </div>

                {/* Summary Metric Cards */}
                <WigMetricCards
                    totalWigs={totalWigs}
                    activeWigs={activeWigs}
                    averageProgress={averageProgress}
                />

                {/* Filter and Table Container */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 space-y-6">
                    {/* Top Toolbar: Filter by Departemen */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-700/60">
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                                <Filter className="w-4 h-4 text-brand-500" />
                                <span>Filter Departemen:</span>
                            </div>
                            <div className="relative flex-1 sm:w-64">
                                <select
                                    value={selectedDept}
                                    onChange={(e) => setSelectedDept(e.target.value)}
                                    className="w-full pl-3 pr-8 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition-colors"
                                >
                                    <option value="">Semua Departemen ({rawWigs.length})</option>
                                    {departements.map((d) => {
                                        const count = rawWigs.filter(w => String(w.departement_id) === String(d.id)).length;
                                        return (
                                            <option key={d.id} value={d.id}>
                                                {d.nama_dept || d.name} ({count})
                                            </option>
                                        );
                                    })}
                                </select>
                            </div>
                            {selectedDept && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedDept('')}
                                    className="text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400 font-medium underline"
                                >
                                    Reset
                                </button>
                            )}
                        </div>

                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            Menampilkan <span className="font-semibold text-slate-700 dark:text-slate-200">{filteredWigs.length}</span> sasaran WIG
                        </div>
                    </div>

                    {/* DataTable */}
                    <DataTable
                        columns={columns}
                        data={filteredWigs}
                        searchable={true}
                        onRowClick={(wig) => router.get(`/wig/${wig.id}`)}
                    />
                </div>
            </div>

            {/* Confirm Modal for Delete */}
            <ConfirmModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal({ isOpen: false, id: null, title: '' })}
                onConfirm={confirmDelete}
                title="Hapus WIG?"
                message={`Apakah Anda yakin ingin menghapus "${confirmModal.title}"? Data lead measures dan riwayat terkait juga akan terhapus.`}
                confirmText="Hapus WIG"
                processing={isDeleting}
            />
        </AuthenticatedLayout>
    );
}
