import React, { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';

export default function HrisImportUsersTab({ readyToImport, roles }) {
    const [selectedIds, setSelectedIds] = useState([]);
    const [roleOverride, setRoleOverride] = useState('');
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return readyToImport || [];
        return (readyToImport || []).filter((row) =>
            [row.nik, row.nama, row.email, row.raw_unit, row.iav_jabatan]
                .filter(Boolean)
                .some((v) => String(v).toLowerCase().includes(term)),
        );
    }, [readyToImport, search]);

    const toggleId = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const toggleAllVisible = () => {
        const visibleIds = filtered.map((r) => r.id);
        const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
        if (allSelected) {
            setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
        } else {
            setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
        }
    };

    const handleProvision = (ids) => {
        if (!ids.length || submitting) return;
        setSubmitting(true);
        router.post(
            '/master-data/hris/provision',
            { employee_ids: ids, role: roleOverride || null },
            {
                preserveScroll: true,
                onFinish: () => {
                    setSubmitting(false);
                    setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
                },
            },
        );
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-surface-50 dark:bg-surface-900/50 p-4 rounded-xl border border-surface-200 dark:border-surface-700">
                <div className="flex flex-wrap items-center gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari NIK, nama, unit, jabatan..."
                        className="w-full sm:w-64 rounded-lg border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-sm text-slate-800 dark:text-slate-200"
                    />
                    <select
                        value={roleOverride}
                        onChange={(e) => setRoleOverride(e.target.value)}
                        className="rounded-lg border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-sm text-slate-800 dark:text-slate-200"
                    >
                        <option value="">Role Otomatis (sesuai Jabatan/Unit)</option>
                        {(roles || []).map((role) => (
                            <option key={role} value={role}>
                                Override Role: {role}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={toggleAllVisible}
                        className="px-3 py-2 rounded-lg text-xs font-semibold border border-surface-300 dark:border-surface-600 text-slate-700 dark:text-slate-200 hover:bg-surface-100 dark:hover:bg-surface-700"
                    >
                        Pilih Semua Tampil ({filtered.length})
                    </button>
                    <button
                        type="button"
                        disabled={!selectedIds.length || submitting}
                        onClick={() => handleProvision(selectedIds)}
                        className="px-4 py-2 rounded-lg text-xs font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white"
                    >
                        {submitting ? 'Memproses...' : `Import Terpilih ke Users (${selectedIds.length})`}
                    </button>
                </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface-50 dark:bg-surface-900/50 border-b border-surface-200 dark:border-surface-700 text-slate-600 dark:text-slate-300">
                        <tr>
                            <th className="px-4 py-3 w-10">Pilih</th>
                            <th className="px-4 py-3">NIK / Kode Karyawan</th>
                            <th className="px-4 py-3">Nama (Format IAV)</th>
                            <th className="px-4 py-3">Unit / Jenjang (IAV)</th>
                            <th className="px-4 py-3">Jabatan / Posisi</th>
                            <th className="px-4 py-3">Departemen & Role Default</th>
                            <th className="px-4 py-3">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-200 dark:divide-surface-700">
                        {filtered.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                                    Tidak ada karyawan aktif HRIS yang belum memiliki akun IAV.
                                </td>
                            </tr>
                        ) : (
                            filtered.map((row) => (
                                <tr key={row.id} className="hover:bg-surface-50 dark:hover:bg-surface-900/30">
                                    <td className="px-4 py-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(row.id)}
                                            onChange={() => toggleId(row.id)}
                                            className="rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                                        />
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs">{row.nik || `PIN ${row.pin}`}</td>
                                    <td className="px-4 py-3">
                                        <div className="font-semibold text-slate-800 dark:text-white">{row.formatted_name}</div>
                                        <div className="text-xs text-slate-400">{row.email || 'Tanpa email di HRIS'}</div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="font-medium text-slate-800 dark:text-slate-200">{row.iav_unit}</span>
                                        {row.iav_jenjang && <span className="ml-1.5 text-xs text-slate-400">({row.iav_jenjang})</span>}
                                    </td>
                                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{row.iav_jabatan}</td>
                                    <td className="px-4 py-3">
                                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{row.iav_departemen}</span>
                                        <span className="ml-2 px-2 py-0.5 rounded-md text-[11px] bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400">
                                            {roleOverride || row.iav_default_role}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <button
                                            type="button"
                                            disabled={submitting}
                                            onClick={() => handleProvision([row.id])}
                                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                                        >
                                            Buat Akun
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
