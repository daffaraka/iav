import React, { useMemo, useState } from 'react';

const STATUS_BADGE = {
    clean: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800',
    fixed: 'bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-900/30 dark:text-brand-300 dark:border-brand-700',
    warning: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700',
    error: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800',
};

const STATUS_LABEL = {
    clean: 'Bersih',
    fixed: 'Diperbaiki',
    warning: 'Warning',
    error: 'Error',
};

function DiffCell({ rawValue, normalizedValue, isFixed, isError }) {
    if (isError) {
        return (
            <span className="inline-block px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                {rawValue || '(kosong)'}
            </span>
        );
    }

    if (isFixed) {
        return (
            <div className="space-y-0.5">
                <span className="block text-[11px] line-through text-slate-400 dark:text-slate-500">
                    {rawValue || '(kosong)'}
                </span>
                <span className="inline-block px-1.5 py-0.5 rounded-md text-xs font-semibold bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">
                    {normalizedValue ?? 'NULL'}
                </span>
            </div>
        );
    }

    return (
        <span className="text-xs text-slate-700 dark:text-slate-200">
            {normalizedValue ?? <span className="text-slate-400 italic">NULL</span>}
        </span>
    );
}

export default function DataPreviewTable({
    rows = [],
    tabRecap = [],
    selectedTab = 'all',
    onSelectTab,
    statusFilter,
    onStatusFilterChange,
}) {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const pageSize = 15;

    const tabScopedRows = useMemo(() => {
        if (selectedTab === 'all') return rows;
        return rows.filter((r) => r.sheet === selectedTab);
    }, [rows, selectedTab]);

    const filteredRows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return tabScopedRows.filter((row) => {
            if (statusFilter !== 'all' && row.status !== statusFilter) {
                return false;
            }
            if (q === '') return true;
            const hay = [
                row.sheet,
                row.normalized?.nama_siswa,
                row.normalized?.nis,
                row.normalized?.nisn,
                row.normalized?.no_telepon,
                row.normalized?.email,
                row.normalized?.asal_sekolah,
                row.normalized?.kelas_label,
                row.raw?.nama_siswa,
                row.raw?.no_telepon,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return hay.includes(q);
        });
    }, [tabScopedRows, statusFilter, search]);

    const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const paginatedRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

    const filterTabs = [
        { key: 'all', label: `Semua (${tabScopedRows.length})` },
        { key: 'error', label: `Error (${tabScopedRows.filter((r) => r.status === 'error').length})` },
        { key: 'warning', label: `Warning (${tabScopedRows.filter((r) => r.status === 'warning').length})` },
        { key: 'fixed', label: `Diperbaiki (${tabScopedRows.filter((r) => r.status === 'fixed').length})` },
        { key: 'clean', label: `Bersih (${tabScopedRows.filter((r) => r.status === 'clean').length})` },
    ];

    const hasFieldError = (row, field) =>
        row.issues?.some((i) => i.field === field && i.severity === 'error');

    return (
        <div className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-softer overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700/70 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    {filterTabs.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => {
                                onStatusFilterChange(tab.key);
                                setPage(1);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                statusFilter === tab.key
                                    ? 'bg-brand-600 text-white shadow-sm'
                                    : 'bg-slate-100 dark:bg-surface-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    {tabRecap.length > 1 && (
                        <select
                            value={selectedTab}
                            onChange={(e) => {
                                onSelectTab(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-lg border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-surface-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:border-brand-500 focus:ring-brand-500"
                        >
                            <option value="all">Semua Tab ({rows.length})</option>
                            {tabRecap.map((t) => (
                                <option key={t.name} value={t.name}>
                                    {t.name} ({t.total})
                                </option>
                            ))}
                        </select>
                    )}

                    <input
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Cari nama, NIS, NISN, kelas, telepon..."
                        className="w-full sm:w-64 rounded-lg border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-surface-900 text-xs sm:text-sm text-slate-800 dark:text-slate-100 focus:border-brand-500 focus:ring-brand-500"
                    />
                </div>
            </div>

            <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse min-w-[1040px]">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-surface-900/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="py-3 px-3">Tab &amp; Baris</th>
                            <th className="py-3 px-3">Status</th>
                            <th className="py-3 px-3">Nama Siswa &amp; NIS/NISN</th>
                            <th className="py-3 px-3">JK</th>
                            <th className="py-3 px-3">TTL (SQL Date)</th>
                            <th className="py-3 px-3">No Telepon</th>
                            <th className="py-3 px-3">Kelas &amp; Asal Sekolah</th>
                            <th className="py-3 px-3">Catatan Validasi / Normalisasi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                        {paginatedRows.length === 0 ? (
                            <tr>
                                <td colSpan="8" className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                                    Tidak ada baris yang cocok dengan filter saat ini.
                                </td>
                            </tr>
                        ) : (
                            paginatedRows.map((row) => (
                                <tr
                                    key={`${row.sheet}-${row.row_number}`}
                                    className="hover:bg-slate-50/80 dark:hover:bg-surface-900/40 align-top"
                                >
                                    <td className="py-3 px-3 text-xs">
                                        <span className="block font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                            {row.sheet}
                                        </span>
                                        <span className="font-mono text-[11px] text-slate-400">
                                            Baris #{row.row_number}
                                        </span>
                                    </td>
                                    <td className="py-3 px-3">
                                        <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold border ${STATUS_BADGE[row.status]}`}>
                                            {STATUS_LABEL[row.status]}
                                        </span>
                                    </td>
                                    <td className="py-3 px-3">
                                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                                            {row.normalized.nama_siswa || <span className="text-rose-500">(Kosong)</span>}
                                        </p>
                                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                            NIS: {row.normalized.nis ?? 'NULL'} | NISN: {row.normalized.nisn ?? 'NULL'}
                                        </p>
                                    </td>
                                    <td className="py-3 px-3">
                                        <DiffCell
                                            rawValue={row.raw.jenis_kelamin}
                                            normalizedValue={row.normalized.jenis_kelamin}
                                            isFixed={Boolean(row.fixes?.jenis_kelamin)}
                                            isError={hasFieldError(row, 'jenis_kelamin')}
                                        />
                                    </td>
                                    <td className="py-3 px-3">
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                            {row.normalized.tempat || '-'}
                                        </p>
                                        <DiffCell
                                            rawValue={row.raw.tanggal_lahir}
                                            normalizedValue={row.normalized.tanggal_lahir}
                                            isFixed={Boolean(row.fixes?.tanggal_lahir)}
                                            isError={hasFieldError(row, 'tanggal_lahir')}
                                        />
                                    </td>
                                    <td className="py-3 px-3 font-mono">
                                        <DiffCell
                                            rawValue={row.raw.no_telepon}
                                            normalizedValue={row.normalized.no_telepon}
                                            isFixed={Boolean(row.fixes?.no_telepon)}
                                            isError={hasFieldError(row, 'no_telepon')}
                                        />
                                    </td>
                                    <td className="py-3 px-3 text-xs">
                                        <DiffCell
                                            rawValue={row.raw.kelas}
                                            normalizedValue={row.normalized.kelas_label}
                                            isFixed={Boolean(row.fixes?.kelas)}
                                            isError={false}
                                        />
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                            Asal: {row.normalized.asal_sekolah || '—'}
                                        </p>
                                    </td>
                                    <td className="py-3 px-3 max-w-xs space-y-1">
                                        {row.issues?.map((iss, idx) => (
                                            <p
                                                key={`iss-${idx}`}
                                                className={`text-[11px] leading-snug ${
                                                    iss.severity === 'error'
                                                        ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                                        : 'text-amber-700 dark:text-amber-300'
                                                }`}
                                            >
                                                • {iss.message}
                                            </p>
                                        ))}
                                        {Object.values(row.fixes || {}).map((fix, idx) => (
                                            <p key={`fix-${idx}`} className="text-[11px] text-brand-700 dark:text-brand-300 leading-snug">
                                                • {fix.note}
                                            </p>
                                        ))}
                                        {(!row.issues || row.issues.length === 0) &&
                                            Object.keys(row.fixes || {}).length === 0 && (
                                                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                                                    Data valid tanpa koreksi
                                                </span>
                                            )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>
                        Menampilkan {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredRows.length)} dari {filteredRows.length} baris
                    </span>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                            Sebelumnya
                        </button>
                        <span className="px-2 font-semibold">
                            {safePage} / {totalPages}
                        </span>
                        <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                            Berikutnya
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
