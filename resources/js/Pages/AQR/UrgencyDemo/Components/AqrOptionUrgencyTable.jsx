import React, { useState, useMemo } from 'react';
import AqrOptionUrgencyRow from './AqrOptionUrgencyRow';

export default function AqrOptionUrgencyTable({ measuredOptions = [], onSimulateOption }) {
    const [search, setSearch] = useState('');
    const [levelFilter, setLevelFilter] = useState('ALL');

    const filteredOptions = useMemo(() => {
        return measuredOptions.filter((opt) => {
            const matchSearch = !search.trim()
                || opt.nama_option.toLowerCase().includes(search.toLowerCase())
                || (opt.kategori_pic || '').toLowerCase().includes(search.toLowerCase());
            const matchLevel = levelFilter === 'ALL' || Number(opt.scale?.level) === Number(levelFilter);
            return matchSearch && matchLevel;
        });
    }, [measuredOptions, search, levelFilter]);

    return (
        <section className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 p-4 sm:p-6 shadow-soft space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white">
                        Matriks Pengukuran Urgensi Seluruh Data AqrOption ({filteredOptions.length})
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        Turunan langsung dari model <code className="font-mono">AqrOption</code> dan histori tiket sekolah jenjang SD–SMA.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama option / PIC..."
                        className="px-3.5 py-2 rounded-lg border border-surface-200 dark:border-slate-600 bg-surface-50 dark:bg-surface-900 text-sm text-slate-800 dark:text-white"
                    />
                    <select
                        value={levelFilter}
                        onChange={(e) => setLevelFilter(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-surface-200 dark:border-slate-600 bg-surface-50 dark:bg-surface-900 text-sm text-slate-800 dark:text-white"
                    >
                        <option value="ALL">Semua Skala Level</option>
                        <option value="5">Level 5 - Kritis</option>
                        <option value="4">Level 4 - Tinggi</option>
                        <option value="3">Level 3 - Sedang</option>
                        <option value="2">Level 2 - Minor</option>
                        <option value="1">Level 1 - Rendah</option>
                    </select>
                </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-surface-200 dark:border-slate-700">
                <table className="w-full text-left border-collapse min-w-[780px]">
                    <thead>
                        <tr className="bg-surface-50 dark:bg-surface-900/80 border-b border-surface-200 dark:border-slate-700 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="py-3 px-4">Nama AqrOption &amp; PIC</th>
                            <th className="py-3 px-4 text-center">Frekuensi (SD / SMP / SMA)</th>
                            <th className="py-3 px-4">Skor ML [-1 s/d +1]</th>
                            <th className="py-3 px-4">Skala Level Urgensi</th>
                            <th className="py-3 px-4">Target SLA</th>
                            <th className="py-3 px-4 text-right">Simulasi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-100 dark:divide-slate-700/80 text-sm">
                        {filteredOptions.map((opt) => (
                            <AqrOptionUrgencyRow
                                key={opt.id}
                                opt={opt}
                                onSimulateOption={onSimulateOption}
                            />
                        ))}
                        {filteredOptions.length === 0 && (
                            <tr>
                                <td colSpan="6" className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                    Tidak ada AqrOption yang sesuai dengan filter pencarian.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
