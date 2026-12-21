import React from 'react';

export default function DelegationRuleRow({ rule, index, subordinates, onChange, errorPic }) {
    const isManual = rule.routing_mode === 'manual';

    return (
        <tr className="border-b border-surface-200 dark:border-surface-800 hover:bg-surface-50/60 dark:hover:bg-surface-800/40 transition-colors">
            <td className="px-4 py-3.5 align-top">
                <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {rule.nama_option}
                </p>
            </td>

            <td className="px-4 py-3.5 align-top w-44">
                <select
                    value={rule.routing_mode}
                    onChange={(e) => onChange(index, 'routing_mode', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                    <option value="manual">Manual (Off)</option>
                    <option value="auto_forward">Auto-Forward</option>
                    <option value="auto_cc">Auto-CC</option>
                </select>
            </td>

            <td className="px-4 py-3.5 align-top w-64">
                <select
                    value={rule.target_pic_id || ''}
                    disabled={isManual}
                    onChange={(e) => onChange(index, 'target_pic_id', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs text-slate-800 dark:text-slate-200 disabled:opacity-45"
                >
                    <option value="">{isManual ? 'Tidak perlu PIC' : 'Pilih Bawahan Target...'}</option>
                    {subordinates.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                            {sub.name} — {sub.jabatan || sub.departemen || 'Pegawai'} ({sub.jenjang || sub.unit})
                        </option>
                    ))}
                </select>
                {errorPic && <p className="mt-1 text-[11px] text-red-500">{errorPic}</p>}
            </td>

            <td className="px-4 py-3.5 align-top w-64">
                <input
                    type="text"
                    disabled={isManual}
                    value={rule.catatan_disposisi || ''}
                    onChange={(e) => onChange(index, 'catatan_disposisi', e.target.value)}
                    placeholder={isManual ? '-' : 'Catatan singkat delegasi (opsional)'}
                    className="w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800 text-xs text-slate-800 dark:text-slate-200 disabled:opacity-45"
                />
            </td>
        </tr>
    );
}
