import React, { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';

export default function HrisReconcileTab({ unmatchedUsers, employees }) {
    const [selectedTargets, setSelectedTargets] = useState({});
    const [busyUserId, setBusyUserId] = useState(null);

    const unlinkedHris = useMemo(
        () => (employees || []).filter((emp) => !emp.user),
        [employees],
    );

    const submitLink = (userId, action) => {
        const hrisEmployeeId = selectedTargets[userId] || null;
        if (action === 'link' && !hrisEmployeeId) return;
        setBusyUserId(userId);
        router.post(
            '/master-data/hris/link',
            {
                user_id: userId,
                action,
                hris_employee_id: action === 'link' ? Number(hrisEmployeeId) : null,
            },
            {
                preserveScroll: true,
                onFinish: () => setBusyUserId(null),
            },
        );
    };

    return (
        <div className="overflow-x-auto rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800">
            <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-surface-50 dark:bg-surface-900/50 border-b border-surface-200 dark:border-surface-700 text-slate-600 dark:text-slate-300">
                    <tr>
                        <th className="px-4 py-3">User IAV</th>
                        <th className="px-4 py-3">NIK / Kode Karyawan</th>
                        <th className="px-4 py-3">Unit & Jabatan / Posisi</th>
                        <th className="px-4 py-3">Tautkan ke Karyawan HRIS</th>
                        <th className="px-4 py-3">Aksi</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-surface-200 dark:divide-surface-700">
                    {(unmatchedUsers || []).length === 0 ? (
                        <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                                Seluruh user yang dikelola HRIS sudah tertaut.
                            </td>
                        </tr>
                    ) : (
                        unmatchedUsers.map((u) => (
                            <tr key={u.id} className="hover:bg-surface-50 dark:hover:bg-surface-900/30">
                                <td className="px-4 py-3">
                                    <div className="font-semibold text-slate-800 dark:text-white">{u.name}</div>
                                    <div className="text-xs text-slate-400">{u.email || `@${u.username}`}</div>
                                </td>
                                <td className="px-4 py-3 font-mono text-xs">{u.kode_karyawan || '-'}</td>
                                <td className="px-4 py-3">
                                    <div className="text-slate-800 dark:text-slate-200">{u.unit}</div>
                                    <div className="text-xs text-slate-400">{u.jabatan}</div>
                                </td>
                                <td className="px-4 py-3">
                                    <select
                                        value={selectedTargets[u.id] || ''}
                                        onChange={(e) =>
                                            setSelectedTargets((prev) => ({ ...prev, [u.id]: e.target.value }))
                                        }
                                        className="w-72 rounded-lg border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-slate-800 dark:text-slate-200"
                                    >
                                        <option value="">-- Pilih Karyawan HRIS --</option>
                                        {unlinkedHris.map((emp) => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.nama} ({emp.nik || `ID ${emp.karyawan_id}`} • {emp.st_kerja || 'KOSONG'})
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={!selectedTargets[u.id] || busyUserId === u.id}
                                            onClick={() => submitLink(u.id, 'link')}
                                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white"
                                        >
                                            Tautkan
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busyUserId === u.id}
                                            onClick={() => submitLink(u.id, 'mark_non_hris')}
                                            className="px-3 py-1.5 rounded-md text-xs font-semibold border border-surface-300 dark:border-surface-600 text-slate-700 dark:text-slate-200 hover:bg-surface-100 dark:hover:bg-surface-700"
                                        >
                                            Tandai Non-HRIS
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
