import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import DelegationRuleRow from './DelegationRuleRow';

export default function DelegationRulesTable({ targetKepsek, initialRules = [], subordinates = [] }) {
    const [search, setSearch] = useState('');
    const { data, setData, put, processing, errors } = useForm({
        target_user_id: targetKepsek?.id || '',
        rules: initialRules,
    });

    const handleRuleChange = (index, field, value) => {
        const updated = data.rules.map((item, idx) => {
            if (idx !== index) return item;
            if (field === 'routing_mode' && value === 'manual') {
                return { ...item, routing_mode: value, target_pic_id: '', catatan_disposisi: '' };
            }
            return { ...item, [field]: value };
        });
        setData('rules', updated);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        put('/dashboard/aqr/auto-forward/rules', { preserveScroll: true });
    };

    const activeCount = data.rules.filter((r) => r.routing_mode !== 'manual').length;

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-surface-900 rounded-xl border border-surface-200 dark:border-surface-800 shadow-sm overflow-hidden"
        >
            <div className="p-5 border-b border-surface-200 dark:border-surface-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        Aturan per Jenis Permasalahan ({activeCount} aktif)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Tentukan mode <span className="font-semibold">Auto-Forward</span> (delegasi ke PIC) atau <span className="font-semibold">Auto-CC</span> (tembusan paralel) untuk setiap opsi.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari jenis masalah..."
                        className="px-3.5 py-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-xs text-slate-800 dark:text-white w-48 sm:w-56"
                    />
                    <button
                        type="submit"
                        disabled={processing}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 shrink-0"
                    >
                        {processing ? 'Menyimpan...' : 'Simpan Aturan'}
                    </button>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full text-left">
                    <thead className="bg-surface-50 dark:bg-surface-800/60 border-b border-surface-200 dark:border-surface-800">
                        <tr>
                            <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Jenis Permasalahan AQR
                            </th>
                            <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Mode Routing
                            </th>
                            <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Bawahan Target
                            </th>
                            <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Catatan Default
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.rules.map((rule, index) => {
                            if (search.trim() && !rule.nama_option.toLowerCase().includes(search.toLowerCase())) {
                                return null;
                            }

                            return (
                                <DelegationRuleRow
                                    key={rule.aqr_option_id}
                                    rule={rule}
                                    index={index}
                                    subordinates={subordinates}
                                    onChange={handleRuleChange}
                                    errorPic={errors[`rules.${index}.target_pic_id`]}
                                />
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </form>
    );
}
