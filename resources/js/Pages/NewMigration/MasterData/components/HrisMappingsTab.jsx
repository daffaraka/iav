import React, { useState } from 'react';
import { router } from '@inertiajs/react';

export default function HrisMappingsTab({ mappings, roles, departements }) {
    const [edits, setEdits] = useState(() => {
        const initial = {};
        (mappings || []).forEach((m) => {
            initial[m.id] = {
                iav_unit: m.iav_unit || '',
                iav_jenjang: m.iav_jenjang || '',
                iav_dept_id: m.iav_dept_id || '',
                iav_departemen: m.iav_departemen || 'Staff',
                iav_default_role: m.iav_default_role || 'staff',
                is_active: Boolean(m.is_active),
            };
        });
        return initial;
    });
    const [savingId, setSavingId] = useState(null);

    const updateField = (id, field, value) => {
        setEdits((prev) => ({
            ...prev,
            [id]: { ...prev[id], [field]: value },
        }));
    };

    const saveMapping = (id) => {
        const payload = edits[id];
        if (!payload) return;
        setSavingId(id);
        router.put(
            `/master-data/hris/mappings/${id}`,
            { ...payload, iav_dept_id: payload.iav_dept_id || null },
            { preserveScroll: true, onFinish: () => setSavingId(null) },
        );
    };

    return (
        <div className="overflow-x-auto rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800">
            <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-surface-50 dark:bg-surface-900/50 border-b border-surface-200 dark:border-surface-700 text-slate-600 dark:text-slate-300">
                    <tr>
                        <th className="px-4 py-3">Unit HRIS (API)</th>
                        <th className="px-4 py-3">Unit IAV</th>
                        <th className="px-4 py-3">Jenjang IAV</th>
                        <th className="px-4 py-3">Departemen Default</th>
                        <th className="px-4 py-3">Dept ID (WIG)</th>
                        <th className="px-4 py-3">Role Default</th>
                        <th className="px-4 py-3">Aksi</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-surface-200 dark:divide-surface-700">
                    {(mappings || []).map((m) => {
                        const row = edits[m.id] || {};
                        return (
                            <tr key={m.id}>
                                <td className="px-4 py-3 font-semibold text-slate-800 dark:text-white">
                                    {m.hris_label}
                                    {m.hris_ref_id ? <span className="ml-1.5 text-xs text-slate-400">#{m.hris_ref_id}</span> : null}
                                </td>
                                <td className="px-4 py-3">
                                    <input
                                        type="text"
                                        value={row.iav_unit || ''}
                                        onChange={(e) => updateField(m.id, 'iav_unit', e.target.value)}
                                        className="w-28 rounded-lg border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
                                    />
                                </td>
                                <td className="px-4 py-3">
                                    <select
                                        value={row.iav_jenjang || ''}
                                        onChange={(e) => updateField(m.id, 'iav_jenjang', e.target.value)}
                                        className="rounded-lg border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
                                    >
                                        <option value="">-</option>
                                        {['BPS', 'KB', 'TK', 'SD', 'SMP', 'SMA'].map((j) => (
                                            <option key={j} value={j}>{j}</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="px-4 py-3">
                                    <input
                                        type="text"
                                        value={row.iav_departemen || ''}
                                        onChange={(e) => updateField(m.id, 'iav_departemen', e.target.value)}
                                        className="w-32 rounded-lg border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
                                    />
                                </td>
                                <td className="px-4 py-3">
                                    <select
                                        value={row.iav_dept_id || ''}
                                        onChange={(e) => updateField(m.id, 'iav_dept_id', e.target.value)}
                                        className="rounded-lg border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
                                    >
                                        <option value="">-</option>
                                        {(departements || []).map((d) => (
                                            <option key={d.id} value={d.id}>{d.nama_dept}</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="px-4 py-3">
                                    <select
                                        value={row.iav_default_role || 'staff'}
                                        onChange={(e) => updateField(m.id, 'iav_default_role', e.target.value)}
                                        className="rounded-lg border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs"
                                    >
                                        {(roles || []).map((r) => (
                                            <option key={r} value={r}>{r}</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="px-4 py-3">
                                    <button
                                        type="button"
                                        disabled={savingId === m.id}
                                        onClick={() => saveMapping(m.id)}
                                        className="px-3 py-1.5 rounded-md text-xs font-semibold bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white"
                                    >
                                        {savingId === m.id ? 'Menyimpan...' : 'Simpan'}
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
